import type MagicString from 'magic-string';
import type { RenderOptions } from '../../utils/renderHelpers';
import type { HasEffectsContext, InclusionContext } from '../ExecutionContext';
import { UNKNOWN_PATH } from '../utils/PathTracker';
import { ReturnReachability } from '../utils/ReturnReachability';
import { UNDEFINED_EXPRESSION } from '../values';
import type * as nodes from './node-unions';
import type * as NodeType from './NodeType';
import { type IncludeChildren, NodeBase } from './shared/Node';

export default class ReturnStatement extends NodeBase {
	declare parent: nodes.ReturnStatementParent;
	declare argument: nodes.Expression | null;
	declare type: NodeType.tReturnStatement;

	private readonly reachability = new ReturnReachability(
		this.scope.context,
		() => this.scope.getReturnValueScope()?.deoptimizeReturnExpressionDependencies(),
		() => this.scope.getReturnValueScope()?.hasOuterMutations() ?? false
	);

	applyDeoptimizations(): void {
		this.deoptimized = true;
		this.reachability.markReached();
	}

	hasEffects(context: HasEffectsContext): boolean {
		if (!this.deoptimized) this.applyDeoptimizations();
		if (!context.ignore.returnYield || this.argument?.hasEffects(context)) return true;
		context.brokenFlow = true;
		return false;
	}

	include(context: InclusionContext, includeChildrenRecursively: IncludeChildren): void {
		if (!this.included) {
			this.includeNode(context, includeChildrenRecursively);
		} else if (!this.deoptimized && (includeChildrenRecursively || !context.brokenFlow)) {
			this.applyDeoptimizations();
		}
		this.argument?.include(context, includeChildrenRecursively);
		context.brokenFlow = true;
	}

	includeNode(context: InclusionContext, includeChildrenRecursively: IncludeChildren = false) {
		this.included = true;
		if (!this.deoptimized && (includeChildrenRecursively || !context.brokenFlow)) {
			this.applyDeoptimizations();
		}
		this.argument?.includePath(UNKNOWN_PATH, context);
	}

	initialise(): void {
		super.initialise();
		this.scope.addReturnExpression(this.argument || UNDEFINED_EXPRESSION, this.reachability);
	}

	render(code: MagicString, options: RenderOptions): void {
		if (this.argument) {
			this.argument.render(code, options, { preventASI: true });
			if (this.argument.start === this.start + 6 /* 'return'.length */) {
				code.prependLeft(this.start + 6, ' ');
			}
		}
	}
}
