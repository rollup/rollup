import type MagicString from 'magic-string';
import { BLANK, EMPTY_ARRAY } from '../../utils/blank';
import type { NodeRenderOptions, RenderOptions } from '../../utils/renderHelpers';
import {
	findFirstOccurrenceOutsideComment,
	findNonWhiteSpace,
	removeLineBreaks
} from '../../utils/renderHelpers';
import UNASSIGNED from '../../utils/unassigned';
import type { DeoptimizableEntity } from '../DeoptimizableEntity';
import type { HasEffectsContext, InclusionContext } from '../ExecutionContext';
import { createInclusionContext } from '../ExecutionContext';
import type { NodeInteraction, NodeInteractionCalled } from '../NodeInteractions';
import { PathMap } from '../utils/PathMap';
import type { EntityPathTracker, ObjectPath } from '../utils/PathTracker';
import { EMPTY_PATH, SHARED_RECURSION_TRACKER, UNKNOWN_PATH } from '../utils/PathTracker';
import { memoizeReturnComposition, type ReturnCompositionState } from '../utils/returnComposition';
import {
	mergeLiteralValues,
	tryCastLiteralValueToBoolean
} from '../utils/tryCastLiteralValueToBoolean';
import type * as nodes from './node-unions';
import type * as NodeType from './NodeType';
import { Flag, isFlagSet, setFlag } from './shared/BitFlags';
import type { ExpressionEntity, LiteralValueOrUnknown } from './shared/Expression';
import { includeInteraction, UnknownValue } from './shared/Expression';
import { MultiExpression } from './shared/MultiExpression';
import type { IncludeChildren } from './shared/Node';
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
	private literalValues: PathMap<LiteralValueOrUnknown> | null = null;
	private invalidations = 0;
	private dependentEntities: Set<DeoptimizableEntity> | null = null;
	private deoptimizedArguments: WeakMap<NodeInteraction, PathMap<true>> | null = null;
	private includedCallArguments: WeakMap<
		InclusionContext,
		WeakMap<NodeInteractionCalled, PathMap<true>>
	> | null = null;

	deoptimizeArgumentsOnInteractionAtPath(
		interaction: NodeInteraction,
		path: ObjectPath,
		recursionTracker: EntityPathTracker
	): void {
		let paths = this.deoptimizedArguments?.get(interaction);
		if (!paths) {
			paths = new PathMap<true>();
			(this.deoptimizedArguments ??= new WeakMap()).set(interaction, paths);
		}
		const entry = paths.at(path);
		if (entry.value === true) return;
		entry.value = true;
		this.consequent.deoptimizeArgumentsOnInteractionAtPath(interaction, path, recursionTracker);
		this.alternate.deoptimizeArgumentsOnInteractionAtPath(interaction, path, recursionTracker);
	}

	deoptimizeCache(): void {
		if (this.hasDeoptimizedCache) return;
		this.hasDeoptimizedCache = true;
		this.invalidations++;
		this.literalValues = null;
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
		const { dependentEntities } = this;
		this.dependentEntities = null;
		if (dependentEntities) {
			for (const entity of dependentEntities) {
				entity.deoptimizeCache();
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
			let entry = (this.literalValues ??= new PathMap()).at(path);
			if (entry.value === UNASSIGNED) {
				let invalidations: number;
				do {
					invalidations = this.invalidations;
					entry = (this.literalValues ??= new PathMap()).at(path);
					// Cut cycles while computing the value for this path
					entry.value = UnknownValue;
					entry.value = this.doGetLiteralValueAtPath(path, recursionTracker);
				} while (invalidations !== this.invalidations);
			}
			if (origin !== this) (this.dependentEntities ??= new Set()).add(origin);
			return entry.value;
		}
		this.expressionsToBeDeoptimized.push(origin);
		return usedBranch.getLiteralValueAtPath(path, recursionTracker, origin);
	}

	private doGetLiteralValueAtPath(
		path: ObjectPath,
		recursionTracker: EntityPathTracker
	): LiteralValueOrUnknown {
		if (this.hasDeoptimizedCache) return UnknownValue;
		const consequentValue = this.consequent.getLiteralValueAtPath(path, recursionTracker, this);
		if (consequentValue === UnknownValue) return UnknownValue;
		const alternateValue = this.alternate.getLiteralValueAtPath(path, recursionTracker, this);
		return mergeLiteralValues(consequentValue, alternateValue);
	}

	getReturnExpressionWhenCalledAtPath(
		path: ObjectPath,
		interaction: NodeInteractionCalled,
		recursionTracker: EntityPathTracker,
		origin: DeoptimizableEntity,
		compositionState: ReturnCompositionState
	): [expression: ExpressionEntity, isPure: boolean] {
		const usedBranch = this.getUsedBranch();
		if (!usedBranch) {
			return memoizeReturnComposition(compositionState, this, path, interaction, origin, state => [
				MultiExpression.of([
					this.consequent.getReturnExpressionWhenCalledAtPath(
						path,
						interaction,
						recursionTracker,
						origin,
						state
					)[0],
					this.alternate.getReturnExpressionWhenCalledAtPath(
						path,
						interaction,
						recursionTracker,
						origin,
						state
					)[0]
				]),
				false
			]);
		}
		this.expressionsToBeDeoptimized.push(origin);
		return usedBranch.getReturnExpressionWhenCalledAtPath(
			path,
			interaction,
			recursionTracker,
			origin,
			compositionState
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
			let interactionsByContext = this.includedCallArguments?.get(context);
			if (!interactionsByContext) {
				interactionsByContext = new WeakMap();
				(this.includedCallArguments ??= new WeakMap()).set(context, interactionsByContext);
			}
			let paths = interactionsByContext.get(interaction);
			if (!paths) {
				paths = new PathMap<true>();
				interactionsByContext.set(interaction, paths);
			}
			const entry = paths.at(EMPTY_PATH);
			if (entry.value === true) return;
			entry.value = true;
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
		if (typeof testValue === 'symbol' || this.hasDeoptimizedCache) return null;
		return (this.usedBranch = testValue ? this.consequent : this.alternate);
	}
}

ConditionalExpression.prototype.includeNode = onlyIncludeSelfNoDeoptimize;
ConditionalExpression.prototype.applyDeoptimizations = doNotDeoptimize;
