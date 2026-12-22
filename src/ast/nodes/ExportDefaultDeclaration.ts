import type MagicString from 'magic-string';
import { unescapeExportName } from '../../utils/exportNames';
import {
	findFirstOccurrenceOutsideComment,
	findNonWhiteSpace,
	type NodeRenderOptions,
	type RenderOptions
} from '../../utils/renderHelpers';
import { getSystemExportStatement } from '../../utils/systemJsRendering';
import { treeshakeNode } from '../../utils/treeshakeNode';
import type { HasEffectsContext, InclusionContext } from '../ExecutionContext';
import type ModuleScope from '../scopes/ModuleScope';
import type { ObjectPath } from '../utils/PathTracker';
import { UNKNOWN_PATH } from '../utils/PathTracker';
import type ExportDefaultVariable from '../variables/ExportDefaultVariable';
import ClassDeclaration from './ClassDeclaration';
import ClassExpression from './ClassExpression';
import FunctionDeclaration from './FunctionDeclaration';
import type Identifier from './Identifier';
import type * as nodes from './node-unions';
import * as NodeType from './NodeType';
import {
	doNotDeoptimize,
	type IncludeChildren,
	NodeBase,
	onlyIncludeSelfNoDeoptimize
} from './shared/Node';

// The header ends at the first non-white-space after "default"
function getDeclarationStart(code: string, start: number): number {
	return findNonWhiteSpace(code, findFirstOccurrenceOutsideComment(code, 'default', start) + 7);
}

function getFunctionIdInsertPosition(code: string, start: number): number {
	const declarationEnd =
		findFirstOccurrenceOutsideComment(code, 'function', start) + 'function'.length;
	code = code.slice(declarationEnd, findFirstOccurrenceOutsideComment(code, '(', declarationEnd));
	const generatorStarPos = findFirstOccurrenceOutsideComment(code, '*');
	if (generatorStarPos === -1) {
		return declarationEnd;
	}
	return declarationEnd + generatorStarPos + 1;
}

function isAnonymousClass(
	declaration: FunctionDeclaration | ClassDeclaration | nodes.Expression
): declaration is ClassDeclaration | ClassExpression {
	return (
		(declaration instanceof ClassDeclaration || declaration instanceof ClassExpression) &&
		declaration.id === null
	);
}

export default class ExportDefaultDeclaration extends NodeBase {
	declare parent: nodes.ExportDefaultDeclarationParent;
	declare declaration: FunctionDeclaration | ClassDeclaration | nodes.Expression;
	declare needsBoundaries: true;
	declare scope: ModuleScope;
	declare type: NodeType.tExportDefaultDeclaration;
	declare variable: ExportDefaultVariable;

	declare private declarationName: string | undefined;

	bind(): void {
		super.bind();
		const name = this.declarationName || this.scope.context.getModuleName();
		// Check if there's already a variable with the same name in the scope. This
		// can cause inconsistencies when using the cache.
		this.variable.name = this.scope.variables.get(name) ? `${name}_default` : name;
	}

	hasEffects(context: HasEffectsContext): boolean {
		const hasEffects = this.declaration.hasEffects(context);
		this.variable.initReached = true;
		return hasEffects;
	}

	include(context: InclusionContext, includeChildrenRecursively: IncludeChildren): void {
		this.included = true;
		this.declaration.include(context, includeChildrenRecursively);
		this.variable.initReached = true;
		if (includeChildrenRecursively) {
			this.scope.context.includeVariableInModule(this.variable, UNKNOWN_PATH, context);
		}
	}

	includePath(path: ObjectPath, context: InclusionContext): void {
		this.included = true;
		this.declaration.includePath(path, context);
	}

	initialise(): void {
		super.initialise();
		const declaration = this.declaration as FunctionDeclaration | ClassDeclaration;
		this.declarationName =
			(declaration.id && declaration.id.name) || (this.declaration as Identifier).name;
		this.variable = this.scope.addExportDefaultDeclaration(this, this.scope.context);
		this.scope.context.addExport(this);
	}

	removeAnnotations(code: MagicString) {
		this.declaration.removeAnnotations(code);
	}

	render(code: MagicString, options: RenderOptions, nodeRenderOptions?: NodeRenderOptions): void {
		const { start, end } = nodeRenderOptions as { end: number; start: number };
		const declarationStart = getDeclarationStart(code.original, this.start);
		let trailingCode = '';

		if (this.declaration instanceof FunctionDeclaration) {
			this.renderNamedDeclaration(
				code,
				declarationStart,
				this.declaration.id === null
					? getFunctionIdInsertPosition(code.original, declarationStart)
					: null,
				options
			);
		} else if (this.declaration instanceof ClassDeclaration && this.declaration.id !== null) {
			this.renderNamedDeclaration(code, declarationStart, null, options);
		} else if (isAnonymousClass(this.declaration) && !this.variable.included) {
			this.renderUnusedAnonymousClass(this.declaration, code, declarationStart, options);
			return;
		} else if (this.declaration instanceof ClassDeclaration) {
			this.renderAnonymousClassDeclaration(this.declaration, code, declarationStart, options);
		} else if (this.variable.getOriginalVariable() !== this.variable) {
			// Remove altogether to prevent redeclaring the same variable
			treeshakeNode(this, code, start, end);
			return;
		} else if (this.variable.included) {
			trailingCode = this.renderVariableDeclaration(code, declarationStart, options);
		} else {
			code.remove(this.start, declarationStart);
			this.declaration.render(code, options, {
				renderedSurroundingElement: NodeType.ExpressionStatement
			});
			if (code.original[this.end - 1] !== ';') {
				code.appendLeft(this.end, ';');
			}
			return;
		}
		this.declaration.render(code, options);
		if (trailingCode) {
			// This needs to happen after the declaration was rendered as rendering can
			// replace the entire declaration, which would drop anything appended to the
			// left of its end.
			code.appendLeft(this.end, trailingCode);
		}
	}

	private renderNamedDeclaration(
		code: MagicString,
		declarationStart: number,
		idInsertPosition: number | null,
		options: RenderOptions
	): void {
		const {
			exportNamesByVariable,
			format,
			snippets: { getPropertyAccess }
		} = options;
		const name = this.variable.getName(getPropertyAccess);
		// Remove `export default`
		code.remove(this.start, declarationStart);

		if (idInsertPosition !== null) {
			code.appendLeft(idInsertPosition, ` ${name}`);
		}
		if (
			format === 'system' &&
			this.declaration instanceof ClassDeclaration &&
			exportNamesByVariable.has(this.variable)
		) {
			code.appendLeft(this.end, ` ${getSystemExportStatement([this.variable], options)};`);
		}
	}

	private renderAnonymousClassDeclaration(
		declaration: ClassDeclaration,
		code: MagicString,
		declarationStart: number,
		options: RenderOptions
	): void {
		const {
			exportNamesByVariable,
			format,
			snippets: { _, getPropertyAccess }
		} = options;
		const name = this.variable.getName(getPropertyAccess);
		// NamedEvaluation gives the class the name "default" like native ESM.
		this.replaceHeader(
			declaration,
			code,
			declarationStart,
			`const ${name}${_}=${_}{${_}default:${_}`
		);
		const systemExport =
			format === 'system' && exportNamesByVariable.has(this.variable)
				? `${_}${getSystemExportStatement([this.variable], options)};`
				: '';
		code.appendLeft(this.end, `${_}}.default;${systemExport}`);
	}

	private replaceHeader(
		declaration: ClassDeclaration | ClassExpression,
		code: MagicString,
		declarationStart: number,
		prefix: string
	): void {
		const firstDecorator = declaration.decorators[0];
		if (firstDecorator && firstDecorator.start < this.start) {
			code.prependLeft(firstDecorator.start, prefix);
			code.remove(this.start, declarationStart);
		} else {
			code.overwrite(this.start, declarationStart, prefix);
		}
	}

	private renderUnusedAnonymousClass(
		declaration: ClassDeclaration | ClassExpression,
		code: MagicString,
		declarationStart: number,
		options: RenderOptions
	): void {
		const {
			snippets: { _ }
		} = options;
		this.replaceHeader(declaration, code, declarationStart, `({${_}default:${_}`);
		declaration.render(code, options);
		const hasTrailingSemicolon = code.original.charCodeAt(this.end - 1) === 59; /*";"*/
		const endPosition = hasTrailingSemicolon ? this.end - 1 : this.end;
		code.appendLeft(endPosition, `${_}})` + (hasTrailingSemicolon ? '' : ';'));
	}

	// Returns the code that still needs to be appended after the declaration was rendered.
	private renderVariableDeclaration(
		code: MagicString,
		declarationStart: number,
		options: RenderOptions
	): string {
		const {
			exportNamesByVariable,
			format,
			snippets: { _, cnst, getPropertyAccess }
		} = options;
		const hasTrailingSemicolon = code.original.charCodeAt(this.end - 1) === 59; /*";"*/
		const systemExportNames = format === 'system' && exportNamesByVariable.get(this.variable);
		// NamedEvaluation gives the class the name "default" like native ESM.
		const defaultObjectStart = isAnonymousClass(this.declaration) ? `{${_}default:${_}` : '';
		const defaultObjectEnd = defaultObjectStart ? `${_}}.default` : '';
		const endPosition = hasTrailingSemicolon ? this.end - 1 : this.end;

		if (systemExportNames && systemExportNames.length === 1) {
			code.overwrite(
				this.start,
				declarationStart,
				`${cnst} ${this.variable.getName(getPropertyAccess)} = exports(${JSON.stringify(
					unescapeExportName(systemExportNames[0])
				)}, ${defaultObjectStart}`
			);
			code.appendRight(endPosition, `${defaultObjectEnd})` + (hasTrailingSemicolon ? '' : ';'));
			return '';
		}
		code.overwrite(
			this.start,
			declarationStart,
			`${cnst} ${this.variable.getName(getPropertyAccess)} = ${defaultObjectStart}`
		);
		if (defaultObjectEnd) {
			code.appendLeft(endPosition, defaultObjectEnd);
		}
		const semicolon = hasTrailingSemicolon ? '' : ';';
		return systemExportNames
			? `${semicolon}${_}${getSystemExportStatement([this.variable], options)};`
			: semicolon;
	}
}

ExportDefaultDeclaration.prototype.needsBoundaries = true;
ExportDefaultDeclaration.prototype.includeNode = onlyIncludeSelfNoDeoptimize;
ExportDefaultDeclaration.prototype.applyDeoptimizations = doNotDeoptimize;
