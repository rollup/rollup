import type MagicString from 'magic-string';
import { BLANK, EMPTY_ARRAY } from '../../utils/blank';
import type { NodeRenderOptions, RenderOptions } from '../../utils/renderHelpers';
import {
	findFirstOccurrenceOutsideComment,
	findNonWhiteSpace,
	removeLineBreaks
} from '../../utils/renderHelpers';
import type { DeoptimizableEntity } from '../DeoptimizableEntity';
import type { HasEffectsContext, InclusionContext } from '../ExecutionContext';
import { createInclusionContext } from '../ExecutionContext';
import type { NodeInteraction, NodeInteractionCalled } from '../NodeInteractions';
import type { EntityPathTracker, ObjectPath } from '../utils/PathTracker';
import { EMPTY_PATH, SHARED_RECURSION_TRACKER, UNKNOWN_PATH } from '../utils/PathTracker';
import { tryCastLiteralValueToBoolean } from '../utils/tryCastLiteralValueToBoolean';
import type ForStatement from './ForStatement';
import type * as nodes from './node-unions';
import * as NodeType from './NodeType';
import { Flag, isFlagSet, setFlag } from './shared/BitFlags';
import type { ExpressionEntity, LiteralValueOrUnknown } from './shared/Expression';
import {
	includeInteraction,
	UnknownFalsyValue,
	UnknownTruthyValue,
	UnknownValue
} from './shared/Expression';
import { MultiExpression } from './shared/MultiExpression';
import type { IncludeChildren, Node } from './shared/Node';
import { doNotDeoptimize, NodeBase, onlyIncludeSelfNoDeoptimize } from './shared/Node';

export default class ConditionalExpression extends NodeBase implements DeoptimizableEntity {
	declare parent: nodes.ConditionalExpressionParent;
	declare alternate: nodes.Expression;
	declare consequent: nodes.Expression;
	declare test: nodes.Expression;
	declare type: NodeType.tConditionalExpression;

	get isBranchResolutionAnalysed(): boolean {
		return isFlagSet(this.flags, Flag.isBranchResolutionAnalysed);
	}
	set isBranchResolutionAnalysed(value: boolean) {
		this.flags = setFlag(this.flags, Flag.isBranchResolutionAnalysed, value);
	}

	private get hasDeoptimizedCache(): boolean {
		return isFlagSet(this.flags, Flag.hasDeoptimizedCache);
	}
	private set hasDeoptimizedCache(value: boolean) {
		this.flags = setFlag(this.flags, Flag.hasDeoptimizedCache, value);
	}

	private expressionsToBeDeoptimized: DeoptimizableEntity[] = [];
	private usedBranch: nodes.Expression | null = null;

	deoptimizeArgumentsOnInteractionAtPath(
		interaction: NodeInteraction,
		path: ObjectPath,
		recursionTracker: EntityPathTracker
	): void {
		this.consequent.deoptimizeArgumentsOnInteractionAtPath(interaction, path, recursionTracker);
		this.alternate.deoptimizeArgumentsOnInteractionAtPath(interaction, path, recursionTracker);
	}

	deoptimizeCache(): void {
		if (this.hasDeoptimizedCache) return;
		this.hasDeoptimizedCache = true;
		if (this.usedBranch !== null) {
			const unusedBranch = this.usedBranch === this.consequent ? this.alternate : this.consequent;
			this.usedBranch = null;
			unusedBranch.deoptimizePath(UNKNOWN_PATH);
			if (this.included) {
				unusedBranch.includePath(UNKNOWN_PATH, createInclusionContext());
			}
			const { expressionsToBeDeoptimized } = this;
			this.expressionsToBeDeoptimized = EMPTY_ARRAY as unknown as DeoptimizableEntity[];
			for (const expression of expressionsToBeDeoptimized) {
				expression.deoptimizeCache();
			}
		}
	}

	deoptimizePath(path: ObjectPath): void {
		const usedBranch = this.getUsedBranch();
		if (usedBranch) {
			usedBranch.deoptimizePath(path);
		} else {
			this.consequent.deoptimizePath(path);
			this.alternate.deoptimizePath(path);
		}
	}

	getLiteralValueAtPath(
		path: ObjectPath,
		recursionTracker: EntityPathTracker,
		origin: DeoptimizableEntity
	): LiteralValueOrUnknown {
		const usedBranch = this.getUsedBranch();
		if (!usedBranch) {
			if (this.hasDeoptimizedCache) {
				return UnknownValue;
			}
			const consequentValue = this.consequent.getLiteralValueAtPath(path, recursionTracker, origin);
			const castedConsequentValue = tryCastLiteralValueToBoolean(consequentValue);
			if (castedConsequentValue === UnknownValue) return UnknownValue;
			const alternateValue = this.alternate.getLiteralValueAtPath(path, recursionTracker, origin);
			const castedAlternateValue = tryCastLiteralValueToBoolean(alternateValue);
			if (castedConsequentValue !== castedAlternateValue) return UnknownValue;
			this.expressionsToBeDeoptimized.push(origin);
			if (consequentValue !== alternateValue)
				return castedConsequentValue ? UnknownTruthyValue : UnknownFalsyValue;
			return consequentValue;
		}
		this.expressionsToBeDeoptimized.push(origin);
		return usedBranch.getLiteralValueAtPath(path, recursionTracker, origin);
	}

	getReturnExpressionWhenCalledAtPath(
		path: ObjectPath,
		interaction: NodeInteractionCalled,
		recursionTracker: EntityPathTracker,
		origin: DeoptimizableEntity
	): [expression: ExpressionEntity, isPure: boolean] {
		const usedBranch = this.getUsedBranch();
		if (!usedBranch)
			return [
				new MultiExpression([
					this.consequent.getReturnExpressionWhenCalledAtPath(
						path,
						interaction,
						recursionTracker,
						origin
					)[0],
					this.alternate.getReturnExpressionWhenCalledAtPath(
						path,
						interaction,
						recursionTracker,
						origin
					)[0]
				]),
				false
			];
		this.expressionsToBeDeoptimized.push(origin);
		return usedBranch.getReturnExpressionWhenCalledAtPath(
			path,
			interaction,
			recursionTracker,
			origin
		);
	}

	hasEffects(context: HasEffectsContext): boolean {
		if (this.test.hasEffects(context)) return true;
		const usedBranch = this.getUsedBranch();
		if (!usedBranch) {
			return this.consequent.hasEffects(context) || this.alternate.hasEffects(context);
		}
		return usedBranch.hasEffects(context);
	}

	hasEffectsOnInteractionAtPath(
		path: ObjectPath,
		interaction: NodeInteraction,
		context: HasEffectsContext
	): boolean {
		const usedBranch = this.getUsedBranch();
		if (!usedBranch) {
			return (
				this.consequent.hasEffectsOnInteractionAtPath(path, interaction, context) ||
				this.alternate.hasEffectsOnInteractionAtPath(path, interaction, context)
			);
		}
		return usedBranch.hasEffectsOnInteractionAtPath(path, interaction, context);
	}

	include(context: InclusionContext, includeChildrenRecursively: IncludeChildren): void {
		this.included = true;
		const usedBranch = this.getUsedBranch();
		if (usedBranch === null || includeChildrenRecursively || this.test.shouldBeIncluded(context)) {
			this.test.include(context, includeChildrenRecursively);
			this.consequent.include(context, includeChildrenRecursively);
			this.alternate.include(context, includeChildrenRecursively);
		} else {
			usedBranch.include(context, includeChildrenRecursively);
		}
	}

	includePath(path: ObjectPath, context: InclusionContext): void {
		this.included = true;
		const usedBranch = this.getUsedBranch();
		if (usedBranch === null || this.test.shouldBeIncluded(context)) {
			this.consequent.includePath(path, context);
			this.alternate.includePath(path, context);
		} else {
			usedBranch.includePath(path, context);
		}
	}

	includeCallArgumentsWhenCalledAtPath(
		path: ObjectPath,
		interaction: NodeInteractionCalled,
		context: InclusionContext
	): void {
		if (path.length === 0) {
			const usedBranch = this.getUsedBranch();
			if (usedBranch) {
				usedBranch.includeCallArgumentsWhenCalledAtPath(EMPTY_PATH, interaction, context);
			} else {
				this.consequent.includeCallArgumentsWhenCalledAtPath(EMPTY_PATH, interaction, context);
				this.alternate.includeCallArgumentsWhenCalledAtPath(EMPTY_PATH, interaction, context);
			}
		} else {
			includeInteraction(interaction, context);
		}
	}

	removeAnnotations(code: MagicString) {
		this.test.removeAnnotations(code);
	}

	render(
		code: MagicString,
		options: RenderOptions,
		{
			isCalleeOfRenderedParent,
			preventASI,
			renderedParentType,
			renderedSurroundingElement
		}: NodeRenderOptions = BLANK
	): void {
		if (this.test.included) {
			this.test.render(code, options, { preventASI, renderedSurroundingElement });
			this.consequent.render(code, options);
			this.alternate.render(code, options);
		} else {
			const usedBranch = this.getUsedBranch();
			const colonPos = findFirstOccurrenceOutsideComment(code.original, ':', this.consequent.end);
			const inclusionStart = findNonWhiteSpace(
				code.original,
				(this.consequent.included
					? findFirstOccurrenceOutsideComment(code.original, '?', this.test.end)
					: colonPos) + 1
			);
			if (preventASI) {
				removeLineBreaks(code, inclusionStart, usedBranch!.start);
			}
			code.remove(this.start, inclusionStart);
			if (this.consequent.included) {
				code.remove(colonPos, this.end);
			}
			if (isInForInitializer(this) && expressionNeedsInParenthesesInForInitializer(usedBranch!)) {
				code.appendRight(usedBranch!.start, '(');
				code.prependLeft(usedBranch!.end, ')');
			}
			this.test.removeAnnotations(code);
			usedBranch!.render(code, options, {
				isCalleeOfRenderedParent,
				preventASI: true,
				renderedParentType: renderedParentType || this.parent.type,
				renderedSurroundingElement: renderedSurroundingElement || this.parent.type
			});
		}
	}

	private getUsedBranch() {
		if (this.isBranchResolutionAnalysed) {
			return this.usedBranch;
		}
		this.isBranchResolutionAnalysed = true;
		const testValue = tryCastLiteralValueToBoolean(
			this.test.getLiteralValueAtPath(EMPTY_PATH, SHARED_RECURSION_TRACKER, this)
		);
		return typeof testValue === 'symbol'
			? null
			: (this.usedBranch = testValue ? this.consequent : this.alternate);
	}
}

ConditionalExpression.prototype.includeNode = onlyIncludeSelfNoDeoptimize;
ConditionalExpression.prototype.applyDeoptimizations = doNotDeoptimize;

function isInForInitializer(node: Node): boolean {
	let child = node;
	let parent = node.parent;
	while (parent) {
		if (parent.type === NodeType.ForStatement) {
			return (parent as ForStatement).init === child;
		}
		if (
			parent.type === NodeType.AssignmentExpression ||
			parent.type === NodeType.BinaryExpression ||
			parent.type === NodeType.ChainExpression ||
			parent.type === NodeType.ConditionalExpression ||
			parent.type === NodeType.LogicalExpression ||
			parent.type === NodeType.SequenceExpression ||
			parent.type === NodeType.VariableDeclaration ||
			parent.type === NodeType.VariableDeclarator
		) {
			child = parent;
			parent = parent.parent;
		} else {
			return false;
		}
	}
	return false;
}

function expressionNeedsInParenthesesInForInitializer(expression: nodes.Expression): boolean {
	switch (expression.type) {
		case NodeType.AssignmentExpression:
			return expressionNeedsInParenthesesInForInitializer(expression.right);
		case NodeType.BinaryExpression:
			return (
				expression.operator === 'in' ||
				expressionNeedsInParenthesesInForInitializer(expression.left) ||
				expressionNeedsInParenthesesInForInitializer(expression.right)
			);
		case NodeType.LogicalExpression:
			return (
				expressionNeedsInParenthesesInForInitializer(expression.left) ||
				expressionNeedsInParenthesesInForInitializer(expression.right)
			);
		case NodeType.SequenceExpression:
			return expression.expressions.some(expressionNeedsInParenthesesInForInitializer);
		default:
			return false;
	}
}
