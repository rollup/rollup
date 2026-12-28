import type MagicString from 'magic-string';
import { LOGLEVEL_WARN } from '../../utils/logging';
import { logCannotCallNamespace } from '../../utils/logs';
import { type RenderOptions } from '../../utils/renderHelpers';
import type { HasEffectsContext, InclusionContext } from '../ExecutionContext';
import { INTERACTION_CALLED } from '../NodeInteractions';
import { containsLocalVariableReference } from '../utils/containsLocalVariableReference';
import type { EntityPathTracker } from '../utils/PathTracker';
import { EMPTY_PATH, SHARED_RECURSION_TRACKER } from '../utils/PathTracker';
import type { ReturnCompositionState } from '../utils/returnComposition';
import LocalVariable from '../variables/LocalVariable';
import Identifier from './Identifier';
import MemberExpression from './MemberExpression';
import type * as nodes from './node-unions';
import * as NodeType from './NodeType';
import { Flag, isFlagSet, setFlag } from './shared/BitFlags';
import CallExpressionBase from './shared/CallExpressionBase';
import type { ExpressionEntity } from './shared/Expression';
import { UNKNOWN_EXPRESSION } from './shared/Expression';
import FunctionBase from './shared/FunctionBase';
import type { IncludeChildren } from './shared/Node';
import { onlyIncludeSelf } from './shared/Node';
import type TemplateLiteral from './TemplateLiteral';

export default class TaggedTemplateExpression extends CallExpressionBase {
	declare parent: nodes.TaggedTemplateExpressionParent;
	declare quasi: TemplateLiteral;
	declare tag: nodes.Expression;
	declare type: NodeType.tTaggedTemplateExpression;

	private get hasCheckedForWarnings(): boolean {
		return isFlagSet(this.flags, Flag.checkedForWarnings);
	}
	private set hasCheckedForWarnings(value: boolean) {
		this.flags = setFlag(this.flags, Flag.checkedForWarnings, value);
	}

	hasEffects(context: HasEffectsContext): boolean {
		if (!this.deoptimized) this.applyDeoptimizations();
		for (const argument of this.quasi.expressions) {
			if (argument.hasEffects(context)) return true;
		}
		return (
			this.tag.hasEffects(context) ||
			this.tag.hasEffectsOnInteractionAtPath(EMPTY_PATH, this.interaction, context)
		);
	}

	include(context: InclusionContext, includeChildrenRecursively: IncludeChildren): void {
		if (!this.included) this.includeNode(context);
		if (includeChildrenRecursively) {
			super.include(context, true);
		} else {
			this.quasi.include(context, false);
			this.tag.include(context, false);
			this.tag.includeCallArgumentsWhenCalledAtPath(EMPTY_PATH, this.interaction, context);
		}
	}

	bind(): void {
		super.bind();
		this.interaction = {
			args: [
				this.tag instanceof MemberExpression && !this.tag.variable ? this.tag.object : null,
				UNKNOWN_EXPRESSION,
				...this.quasi.expressions
			],
			type: INTERACTION_CALLED,
			withNew: false
		};
		if (this.tag instanceof FunctionBase) {
			this.scope.addCalledFunctionScope(this.tag.scope);
		} else if (this.tag instanceof Identifier) {
			if (this.tag.variable instanceof LocalVariable) {
				this.scope.addCalledLocalVariable(this.tag.variable);
			}
		} else if (containsLocalVariableReference(this.tag)) {
			this.scope.markUnresolvedLocalCall();
		}
	}

	render(code: MagicString, options: RenderOptions): void {
		this.tag.render(code, options, { isCalleeOfRenderedParent: true });
		this.quasi.render(code, options);

		if (!this.hasCheckedForWarnings && this.tag.type === NodeType.Identifier) {
			this.hasCheckedForWarnings = true;

			const { name } = this.tag;
			const variable = this.scope.findVariable(name);

			if (variable.isNamespace) {
				this.scope.context.log(LOGLEVEL_WARN, logCannotCallNamespace(name), this.start);
			}
		}
	}

	applyDeoptimizations() {
		this.deoptimized = true;
		this.tag.deoptimizeArgumentsOnInteractionAtPath(
			this.interaction,
			EMPTY_PATH,
			SHARED_RECURSION_TRACKER
		);
		this.scope.context.requestTreeshakingPass();
	}

	protected computeReturnExpression(
		recursionTracker: EntityPathTracker,
		compositionState: ReturnCompositionState
	): [expression: ExpressionEntity, isPure: boolean] {
		return this.tag.getReturnExpressionWhenCalledAtPath(
			EMPTY_PATH,
			this.interaction,
			recursionTracker,
			this,
			compositionState
		);
	}
}

TaggedTemplateExpression.prototype.includeNode = onlyIncludeSelf;
