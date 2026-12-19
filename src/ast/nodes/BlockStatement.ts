import type MagicString from 'magic-string';
import { type RenderOptions, renderStatementList } from '../../utils/renderHelpers';
import type { HasEffectsContext, InclusionContext } from '../ExecutionContext';
import BlockScope from '../scopes/BlockScope';
import type ChildScope from '../scopes/ChildScope';
import type ReturnValueScope from '../scopes/ReturnValueScope';
import { ReturnReachability } from '../utils/ReturnReachability';
import { UNDEFINED_EXPRESSION } from '../values';
import ExpressionStatement from './ExpressionStatement';
import type * as nodes from './node-unions';
import * as NodeType from './NodeType';
import { Flag, isFlagSet, setFlag } from './shared/BitFlags';
import {
	doNotDeoptimize,
	type IncludeChildren,
	type Node,
	NodeBase,
	onlyIncludeSelfNoDeoptimize
} from './shared/Node';

export default class BlockStatement extends NodeBase {
	declare parent: nodes.BlockStatementParent;
	declare body: readonly nodes.Statement[];
	declare type: NodeType.tBlockStatement;
	private implicitReturnReachability: ReturnReachability | null = null;
	private returnValueScope: ReturnValueScope | null = null;

	private get deoptimizeBody(): boolean {
		return isFlagSet(this.flags, Flag.deoptimizeBody);
	}
	private set deoptimizeBody(value: boolean) {
		this.flags = setFlag(this.flags, Flag.deoptimizeBody, value);
	}

	private get directlyIncluded(): boolean {
		return isFlagSet(this.flags, Flag.directlyIncluded);
	}
	private set directlyIncluded(value: boolean) {
		this.flags = setFlag(this.flags, Flag.directlyIncluded, value);
	}

	addImplicitReturnExpressionToScope(returnValueScope: ReturnValueScope): void {
		this.returnValueScope = returnValueScope;
		const lastStatement = this.body[this.body.length - 1];
		if (!lastStatement || lastStatement.type !== NodeType.ReturnStatement) {
			const reachability = new ReturnReachability(this.scope.context);
			this.implicitReturnReachability = reachability;
			returnValueScope.addReturnExpression(UNDEFINED_EXPRESSION, reachability);
			if (this.deoptimizeBody) reachability.markReached();
		}
	}

	createScope(parentScope: ChildScope): void {
		this.scope = (this.parent as Node).preventChildBlockScope
			? (parentScope as ChildScope)
			: new BlockScope(parentScope);
	}

	hasEffects(context: HasEffectsContext): boolean {
		if (this.deoptimizeBody) return true;
		let hasEffect = false;
		let analysedAllReachableStatements = true;
		for (const node of this.body) {
			if (context.brokenFlow) break;
			if ((hasEffect = node.hasEffects(context))) {
				analysedAllReachableStatements = false;
				break;
			}
		}

		if (analysedAllReachableStatements) {
			if (!context.brokenFlow && this.implicitReturnReachability) {
				this.implicitReturnReachability.markReached();
			}
			this.returnValueScope?.markReturnExpressionsAnalysed();
		}
		return hasEffect;
	}

	include(context: InclusionContext, includeChildrenRecursively: IncludeChildren): void {
		if (!(this.deoptimizeBody && this.directlyIncluded)) {
			this.included = true;
			this.directlyIncluded = true;
			if (this.deoptimizeBody) includeChildrenRecursively = true;
			for (const node of this.body) {
				if (includeChildrenRecursively || node.shouldBeIncluded(context))
					node.include(context, includeChildrenRecursively);
			}

			if (this.implicitReturnReachability && (includeChildrenRecursively || !context.brokenFlow)) {
				this.implicitReturnReachability.markReached();
			}
			this.returnValueScope?.markReturnExpressionsAnalysed();
		}
	}

	initialise(): void {
		const firstBodyStatement = this.body[0];
		this.deoptimizeBody =
			firstBodyStatement instanceof ExpressionStatement &&
			firstBodyStatement.directive === 'use asm';
	}

	render(code: MagicString, options: RenderOptions): void {
		if (this.body.length > 0) {
			renderStatementList(this.body, code, this.start + 1, this.end - 1, options);
		} else {
			super.render(code, options);
		}
	}
}

BlockStatement.prototype.includeNode = onlyIncludeSelfNoDeoptimize;
BlockStatement.prototype.applyDeoptimizations = doNotDeoptimize;
