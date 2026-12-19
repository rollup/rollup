import type ExternalModule from '../../ExternalModule';
import type Module from '../../Module';
import type { RenderOptions } from '../../utils/renderHelpers';
import type { HasEffectsContext, InclusionContext } from '../ExecutionContext';
import type { NodeInteraction } from '../NodeInteractions';
import { INTERACTION_ACCESSED } from '../NodeInteractions';
import type JSXOpeningElement from '../nodes/JSXOpeningElement';
import type JSXOpeningFragment from '../nodes/JSXOpeningFragment';
import type MemberExpression from '../nodes/MemberExpression';
import * as NodeType from '../nodes/NodeType';
import { ExpressionEntity } from '../nodes/shared/Expression';
import type IdentifierBase from '../nodes/shared/IdentifierBase';
import type JSXElementBase from '../nodes/shared/JSXElementBase';
import type { VariableKind } from '../nodes/shared/VariableKinds';
import type { ObjectPath } from '../utils/PathTracker';

export type UsedPlace =
	IdentifierBase | MemberExpression | JSXElementBase | JSXOpeningElement | JSXOpeningFragment;

export default class Variable extends ExpressionEntity {
	alwaysRendered = false;
	forbiddenNames: Set<string> | null = null;
	globalName: string | null = null;
	initReached = false;
	isId = false;
	// both NamespaceVariable and ExternalVariable can be namespaces
	isNamespace?: boolean;
	kind: VariableKind | null = null;
	module?: Module | ExternalModule;
	renderBaseName: string | null = null;
	renderName: string | null = null;

	private renderedLikeHoisted?: Variable;

	readonly isReassigned = false;
	markReassigned() {
		(this as { isReassigned: boolean }).isReassigned = true;
	}

	// Unlike isReassigned, set eagerly during binding for every assignment,
	// including ones that are never included
	readonly isTargetOfAssignment = false;
	markTargetOfAssignment() {
		(this as { isTargetOfAssignment: boolean }).isTargetOfAssignment = true;
	}

	readonly isTargetOfMutation = false;
	markTargetOfMutation() {
		(this as { isTargetOfMutation: boolean }).isTargetOfMutation = true;
	}

	constructor(public name: string) {
		super();
	}

	/**
	 * Binds identifiers that reference this variable to this variable.
	 * Necessary to be able to change variable names.
	 */
	addReference(_identifier: IdentifierBase): void {}

	isPossibleTDZ(_identifier: IdentifierBase): boolean {
		return false;
	}

	markReferencedFrom(_usedPlace: UsedPlace): void {}

	private onlyFunctionCallUsed = true;
	/**
	 * Check if the identifier variable is only used as function call
	 * @returns true if the variable is only used as function call
	 */
	getOnlyFunctionCallUsed(): boolean {
		return this.onlyFunctionCallUsed;
	}

	/**
	 * Collect the places where the identifier variable is used
	 * @param usedPlace Where the variable is used
	 */
	addUsedPlace(usedPlace: UsedPlace): void {
		const isFunctionCall =
			usedPlace.parent.type === NodeType.CallExpression && usedPlace.parent.callee === usedPlace;
		if (!isFunctionCall && usedPlace.parent.type !== NodeType.ExportDefaultDeclaration) {
			this.onlyFunctionCallUsed = false;
		}
	}

	/**
	 * Prevent this variable from being renamed to this name to avoid name
	 * collisions
	 */
	forbidName(name: string) {
		(this.forbiddenNames ||= new Set()).add(name);
	}

	getBaseVariableName(): string {
		return (
			this.getNamingVariable()?.getBaseVariableName() ||
			this.renderBaseName ||
			this.renderName ||
			this.name
		);
	}

	getName(
		getPropertyAccess: (name: string) => string,
		useOriginalName?: RenderOptions['useOriginalName']
	): string {
		if (this.globalName) {
			return this.globalName;
		}
		if (useOriginalName?.(this)) {
			return this.name;
		}
		const namingVariable = this.getNamingVariable();
		if (namingVariable) {
			return namingVariable.getName(getPropertyAccess, useOriginalName);
		}
		const name = this.renderName || this.name;
		return this.renderBaseName ? `${this.renderBaseName}${getPropertyAccess(name)}` : name;
	}

	hasEffectsOnInteractionAtPath(
		path: ObjectPath,
		{ type }: NodeInteraction,
		_context: HasEffectsContext
	): boolean {
		return type !== INTERACTION_ACCESSED || path.length > 0;
	}

	/**
	 * Marks this variable as being part of the bundle, which is usually the case
	 * when one of its identifiers becomes part of the bundle. Returns true if it
	 * has not been included previously. Once a variable is included, it should
	 * take care all its declarations are included.
	 */
	includePath(path: ObjectPath, context: InclusionContext): void {
		this.included = true;
		this.renderedLikeHoisted?.includePath(path, context);
	}

	/**
	 * Links this variable to a hoisted variable. Including this variable then
	 * includes the hoisted variable, and while the hoisted variable renders as an
	 * identifier, this variable renders with its name.
	 */
	renderLikeHoisted(variable: Variable): void {
		this.renderedLikeHoisted = variable;
	}

	getHoistedVariable(): Variable | undefined {
		return this.renderedLikeHoisted;
	}

	private getNamingVariable(): Variable | undefined {
		return this.renderedLikeHoisted?.renderBaseName === null ? this.renderedLikeHoisted : undefined;
	}

	markCalledFromTryStatement(): void {}

	addReassignedValue(_value: ExpressionEntity): void {}

	setRenderNames(baseName: string | null, name: string | null): void {
		this.renderBaseName = baseName;
		this.renderName = name;
	}
}
