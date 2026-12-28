import type MagicString from 'magic-string';
import type { NormalizedTreeshakingOptions } from '../../rollup/types';
import { renderCallArguments } from '../../utils/renderCallArguments';
import type { RenderOptions } from '../../utils/renderHelpers';
import type { HasEffectsContext, InclusionContext } from '../ExecutionContext';
import type { NodeInteraction, NodeInteractionCalled } from '../NodeInteractions';
import { INTERACTION_ACCESSED, INTERACTION_CALLED } from '../NodeInteractions';
import { containsLocalVariableReference } from '../utils/containsLocalVariableReference';
import {
	EMPTY_PATH,
	type ObjectPath,
	SHARED_RECURSION_TRACKER,
	UNKNOWN_PATH
} from '../utils/PathTracker';
import LocalVariable from '../variables/LocalVariable';
import Identifier from './Identifier';
import MemberExpression from './MemberExpression';
import type * as nodes from './node-unions';
import type * as NodeType from './NodeType';
import FunctionBase from './shared/FunctionBase';
import type { IncludeChildren } from './shared/Node';
import { NodeBase } from './shared/Node';
import type Super from './Super';

export default class NewExpression extends NodeBase {
	declare parent: nodes.NewExpressionParent;
	declare arguments: nodes.Expression[];
	declare callee: nodes.Expression;
	declare type: NodeType.tNewExpression;
	declare private interaction: NodeInteractionCalled;
	/** Marked with #__PURE__ annotation */
	annotationPure?: boolean;

	bind(): void {
		super.bind();
		for (const argument of this.arguments) {
			let object: nodes.Expression | Super = argument;
			while (object instanceof MemberExpression) {
				object = object.object;
			}
			if (object instanceof Identifier && object.variable) {
				this.scope.markVariableMutation(object.variable);
			}
		}
		if (this.callee instanceof FunctionBase) {
			this.scope.addCalledFunctionScope(this.callee.scope);
		} else if (this.callee instanceof Identifier) {
			if (this.callee.variable instanceof LocalVariable) {
				this.scope.addCalledLocalVariable(this.callee.variable);
			}
		} else if (containsLocalVariableReference(this.callee)) {
			this.scope.markUnresolvedLocalCall();
		}
	}

	hasEffects(context: HasEffectsContext): boolean {
		if (!this.deoptimized) this.applyDeoptimizations();
		for (const argument of this.arguments) {
			if (argument.hasEffects(context)) return true;
		}
		if (this.annotationPure) {
			return false;
		}
		return (
			this.callee.hasEffects(context) ||
			this.callee.hasEffectsOnInteractionAtPath(EMPTY_PATH, this.interaction, context)
		);
	}

	hasEffectsOnInteractionAtPath(path: ObjectPath, { type }: NodeInteraction): boolean {
		return path.length > 0 || type !== INTERACTION_ACCESSED;
	}

	include(context: InclusionContext, includeChildrenRecursively: IncludeChildren): void {
		if (!this.included) this.includeNode(context);
		if (includeChildrenRecursively) {
			super.include(context, true);
		} else {
			this.callee.include(context, false);
			this.callee.includeCallArgumentsWhenCalledAtPath(EMPTY_PATH, this.interaction, context);
		}
	}

	includeNode(context: InclusionContext) {
		this.included = true;
		if (!this.deoptimized) this.applyDeoptimizations();
		this.callee.includePath(UNKNOWN_PATH, context);
	}

	initialise(): void {
		super.initialise();
		this.interaction = {
			args: [null, ...this.arguments],
			type: INTERACTION_CALLED,
			withNew: true
		};
		if (
			this.annotations &&
			(this.scope.context.options.treeshake as NormalizedTreeshakingOptions).annotations
		) {
			this.annotationPure = this.annotations.some(comment => comment.type === 'pure');
		}
	}

	render(code: MagicString, options: RenderOptions) {
		this.callee.render(code, options);
		renderCallArguments(code, options, this);
	}

	applyDeoptimizations() {
		this.deoptimized = true;
		this.callee.deoptimizeArgumentsOnInteractionAtPath(
			this.interaction,
			EMPTY_PATH,
			SHARED_RECURSION_TRACKER
		);
		this.scope.context.requestTreeshakingPass();
	}
}
