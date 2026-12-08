import { childNodeKeys } from '../ast/childNodeKeys';
import type FunctionExpression from '../ast/nodes/FunctionExpression';
import * as NodeType from '../ast/nodes/NodeType';
import type Program from '../ast/nodes/Program';
import type ClassNode from '../ast/nodes/shared/ClassNode';
import type FunctionNode from '../ast/nodes/shared/FunctionNode';
import type { Node } from '../ast/nodes/shared/Node';
import type ChildScope from '../ast/scopes/ChildScope';
import type ParameterScope from '../ast/scopes/ParameterScope';
import type Scope from '../ast/scopes/Scope';
import {
	getLineStarts,
	getPosition,
	type ScopeDescription,
	type ScopeKind,
	type ScopeVariable,
	sortChildrenByStart
} from './scopeDescriptions';

const NON_DECLARED_VARIABLE_NAMES = new Set(['arguments', 'default', 'this']);

// The kinds match the ones the parser records for the same nodes so that analysed
// and parsed scopes agree.
const SCOPE_KIND_BY_NODE_TYPE: Partial<Record<string, ScopeKind>> = {
	[NodeType.ArrowFunctionExpression]: 'function',
	[NodeType.BlockStatement]: 'block',
	[NodeType.CatchClause]: 'catch',
	[NodeType.ClassDeclaration]: 'class',
	[NodeType.ClassExpression]: 'class',
	[NodeType.ForInStatement]: 'block',
	[NodeType.ForOfStatement]: 'block',
	[NodeType.ForStatement]: 'block',
	[NodeType.FunctionDeclaration]: 'function',
	[NodeType.FunctionExpression]: 'function',
	[NodeType.StaticBlock]: 'block',
	[NodeType.SwitchStatement]: 'block'
};

// Rollup splits one source construct over several scope objects and elides the body
// scopes of functions, classes and catch clauses, so a construct is described by a
// single scope owning the variables of all scope objects belonging to it. Scopes are
// ordered from the innermost to the outermost one so that a name declared in several
// of them is listed once with the innermost declaration.
const getOwnedScopes = (node: Node): ChildScope[] => {
	const scope = node.scope as ChildScope;
	switch (node.type) {
		case NodeType.FunctionDeclaration:
		case NodeType.FunctionExpression:
		case NodeType.ArrowFunctionExpression:
		case NodeType.CatchClause: {
			const functionScopes = [(scope as ParameterScope).bodyScope, scope];
			if (node.type === NodeType.FunctionExpression) {
				functionScopes.push((node as FunctionExpression).idScope);
			}
			return functionScopes;
		}
		case NodeType.ClassDeclaration:
		case NodeType.ClassExpression: {
			const classBodyScope = (node as ClassNode).body.scope;
			return [classBodyScope.instanceScope, classBodyScope, scope];
		}
		default: {
			return [scope];
		}
	}
};

const getScopeName = (node: Node): string | null => {
	switch (node.type) {
		case NodeType.FunctionDeclaration:
		case NodeType.FunctionExpression: {
			return (node as FunctionNode).id?.name ?? null;
		}
		case NodeType.ClassDeclaration:
		case NodeType.ClassExpression: {
			return (node as ClassNode).id?.name ?? null;
		}
		default: {
			return null;
		}
	}
};

const addVariables = (target: ScopeVariable[], scopes: readonly Scope[]): void => {
	const knownNames = new Set(target.map(({ name }) => name));
	for (const scope of scopes) {
		for (const [name, variable] of scope.variables) {
			if (!NON_DECLARED_VARIABLE_NAMES.has(name) && !knownNames.has(name)) {
				knownNames.add(name);
				target.push({ name, variable });
			}
		}
	}
};

// Decorators and the discriminant of a switch statement are evaluated in the
// enclosing scope, as in the parser's scope boundaries.
const ENCLOSING_SCOPE_CHILD_KEYS: Partial<Record<string, readonly string[]>> = {
	[NodeType.ClassDeclaration]: ['decorators'],
	[NodeType.ClassExpression]: ['decorators'],
	[NodeType.SwitchStatement]: ['discriminant']
};

const OWN_SCOPE_CHILD_KEYS: Partial<Record<string, readonly string[]>> = Object.fromEntries(
	Object.entries(ENCLOSING_SCOPE_CHILD_KEYS).map(([type, enclosingScopeChildKeys]) => [
		type,
		childNodeKeys[type].filter(childKey => !enclosingScopeChildKeys?.includes(childKey))
	])
);

const NO_CHILDREN: readonly Node[] = [];

const getChildren = (node: Node, childKeys: readonly string[]): Node[] => {
	const children: Node[] = [];
	for (const key of childKeys) {
		const value = (node as unknown as Record<string, Node | (Node | null)[] | null>)[key];
		if (Array.isArray(value)) {
			for (const child of value) {
				if (child) {
					children.push(child);
				}
			}
		} else if (value) {
			children.push(value);
		}
	}
	return children;
};

const getScopeStart = (node: Node, enclosingScopeChildren: readonly Node[]): number =>
	enclosingScopeChildren.reduce((start, child) => Math.max(start, child.end), node.start);

const describeScope = (
	node: Node,
	kind: ScopeKind,
	enclosing: ScopeDescription,
	descriptionsByScope: Map<Scope, ScopeDescription>,
	lineStarts: readonly number[],
	enclosingScopeChildren: readonly Node[]
): ScopeDescription => {
	const description: ScopeDescription = {
		children: [],
		end: getPosition(lineStarts, node.end),
		isStackFrame: kind === 'function',
		kind,
		name: getScopeName(node),
		start: getPosition(lineStarts, getScopeStart(node, enclosingScopeChildren)),
		variables: []
	};
	const ownedScopes = getOwnedScopes(node);
	for (const scope of ownedScopes) {
		descriptionsByScope.set(scope, description);
	}
	addVariables(description.variables, ownedScopes);
	enclosing.children.push(description);
	return description;
};

const describeChildren = (
	node: Node,
	description: ScopeDescription,
	descriptionsByScope: Map<Scope, ScopeDescription>,
	lineStarts: readonly number[],
	childKeys: readonly string[]
): void => {
	for (const child of getChildren(node, childKeys)) {
		describeNode(child, description, descriptionsByScope, lineStarts);
	}
};

const describeNode = (
	node: Node,
	enclosing: ScopeDescription,
	descriptionsByScope: Map<Scope, ScopeDescription>,
	lineStarts: readonly number[]
): void => {
	const enclosingScopeChildKeys = ENCLOSING_SCOPE_CHILD_KEYS[node.type];
	const enclosingScopeChildren = enclosingScopeChildKeys
		? getChildren(node, enclosingScopeChildKeys)
		: NO_CHILDREN;
	for (const child of enclosingScopeChildren) {
		describeNode(child, enclosing, descriptionsByScope, lineStarts);
	}
	let description = enclosing;
	const kind = SCOPE_KIND_BY_NODE_TYPE[node.type];
	if (kind) {
		description =
			descriptionsByScope.get(node.scope as ChildScope) ??
			describeScope(node, kind, enclosing, descriptionsByScope, lineStarts, enclosingScopeChildren);
	}
	describeChildren(
		node,
		description,
		descriptionsByScope,
		lineStarts,
		OWN_SCOPE_CHILD_KEYS[node.type] ?? childNodeKeys[node.type]
	);
};

export const getModuleScopes = (
	program: Program,
	code: string,
	importedVariables: readonly ScopeVariable[]
): ScopeDescription => {
	const lineStarts = getLineStarts(code);
	const descriptionsByScope = new Map<Scope, ScopeDescription>();
	const moduleScope = program.scope as ChildScope;
	const description: ScopeDescription = {
		children: [],
		end: getPosition(lineStarts, code.length),
		isStackFrame: false,
		kind: 'module',
		name: null,
		start: { column: 0, line: 0 },
		variables: []
	};
	descriptionsByScope.set(moduleScope, description);
	description.variables.push(...importedVariables);
	addVariables(description.variables, [moduleScope]);
	describeChildren(
		program,
		description,
		descriptionsByScope,
		lineStarts,
		childNodeKeys[program.type]
	);
	sortChildrenByStart(description);
	return description;
};
