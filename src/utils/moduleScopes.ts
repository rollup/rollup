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
import type Variable from '../ast/variables/Variable';
import type { Position } from './sourcemapScopes';

export type ScopeKind = 'block' | 'catch' | 'class' | 'function' | 'module';

export interface ScopeVariable {
	name: string;
	variable: Variable | null;
}

export interface ScopeDescription {
	children: ScopeDescription[];
	end: Position;
	isStackFrame: boolean;
	kind: string | null;
	name: string | null;
	start: Position;
	variables: ScopeVariable[];
}

const NON_DECLARED_VARIABLE_NAMES = new Set(['arguments', 'default', 'this']);

const SCOPE_CREATING_NODE_TYPES = new Set<string>([
	NodeType.BlockStatement,
	NodeType.CatchClause,
	NodeType.ClassDeclaration,
	NodeType.ClassExpression,
	NodeType.ForInStatement,
	NodeType.ForOfStatement,
	NodeType.ForStatement,
	NodeType.FunctionDeclaration,
	NodeType.FunctionExpression,
	NodeType.ArrowFunctionExpression,
	NodeType.StaticBlock,
	NodeType.SwitchStatement
]);

export const getLineStarts = (code: string): number[] => {
	const lineStarts = [0];
	let lineStart = 0;
	while (true) {
		lineStart = code.indexOf('\n', lineStart);
		if (lineStart === -1) return lineStarts;
		lineStarts.push(++lineStart);
	}
};

const getPosition = (lineStarts: readonly number[], offset: number): Position => {
	let lowerBound = 0;
	let upperBound = lineStarts.length - 1;
	while (lowerBound < upperBound) {
		const middle = (lowerBound + upperBound + 1) >> 1;
		if (lineStarts[middle] <= offset) {
			lowerBound = middle;
		} else {
			upperBound = middle - 1;
		}
	}
	return { column: offset - lineStarts[lowerBound], line: lowerBound };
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

const getKind = (node: Node): ScopeKind => {
	switch (node.type) {
		case NodeType.FunctionDeclaration:
		case NodeType.FunctionExpression:
		case NodeType.ArrowFunctionExpression: {
			return 'function';
		}
		case NodeType.ClassDeclaration:
		case NodeType.ClassExpression: {
			return 'class';
		}
		case NodeType.CatchClause: {
			return 'catch';
		}
		default: {
			return 'block';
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

// Decorators are evaluated before their node, so their code lies outside the node's own
// span and describing only the node would cut the scopes of their contents off.
const getNodeStart = (node: Node): number => {
	const { decorators } = node as { decorators?: readonly { start: number }[] };
	return Math.min(decorators?.[0]?.start ?? node.start, node.start);
};

const describeScope = (
	node: Node,
	enclosing: ScopeDescription,
	descriptionsByScope: Map<Scope, ScopeDescription>,
	lineStarts: readonly number[]
): ScopeDescription => {
	const kind = getKind(node);
	const description: ScopeDescription = {
		children: [],
		end: getPosition(lineStarts, node.end),
		isStackFrame: kind === 'function',
		kind,
		name: getScopeName(node),
		start: getPosition(lineStarts, getNodeStart(node)),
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
	lineStarts: readonly number[]
): void => {
	for (const key of childNodeKeys[node.type]) {
		const value = (node as unknown as Record<string, Node | (Node | null)[] | null>)[key];
		if (Array.isArray(value)) {
			for (const child of value) {
				if (child) {
					describeNode(child, description, descriptionsByScope, lineStarts);
				}
			}
		} else if (value) {
			describeNode(value, description, descriptionsByScope, lineStarts);
		}
	}
};

const describeNode = (
	node: Node,
	enclosing: ScopeDescription,
	descriptionsByScope: Map<Scope, ScopeDescription>,
	lineStarts: readonly number[]
): void => {
	let description = enclosing;
	if (SCOPE_CREATING_NODE_TYPES.has(node.type)) {
		description =
			descriptionsByScope.get(node.scope as ChildScope) ??
			describeScope(node, enclosing, descriptionsByScope, lineStarts);
	}
	describeChildren(node, description, descriptionsByScope, lineStarts);
};

const sortChildrenByStart = (description: ScopeDescription): void => {
	description.children.sort(
		(child, other) => child.start.line - other.start.line || child.start.column - other.start.column
	);
	for (const child of description.children) {
		sortChildrenByStart(child);
	}
};

export const getModuleScopes = (program: Program, code: string): ScopeDescription => {
	const lineStarts = getLineStarts(code);
	const descriptionsByScope = new Map<Scope, ScopeDescription>();
	const moduleScope = program.scope as ChildScope;
	const description: ScopeDescription = {
		children: [],
		end: getPosition(lineStarts, code.length),
		isStackFrame: true,
		kind: 'module',
		name: null,
		start: { column: 0, line: 0 },
		variables: []
	};
	descriptionsByScope.set(moduleScope, description);
	addVariables(description.variables, [moduleScope]);
	describeChildren(program, description, descriptionsByScope, lineStarts);
	sortChildrenByStart(description);
	return description;
};
