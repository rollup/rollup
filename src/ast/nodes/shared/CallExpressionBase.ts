import type { DeoptimizableEntity } from '../../DeoptimizableEntity';
import type { HasEffectsContext, InclusionContext } from '../../ExecutionContext';
import type { NodeInteraction, NodeInteractionCalled } from '../../NodeInteractions';
import { INTERACTION_ASSIGNED, INTERACTION_CALLED } from '../../NodeInteractions';
import {
	type EntityPathTracker,
	type ObjectPath,
	SHARED_RECURSION_TRACKER,
	UNKNOWN_PATH
} from '../../utils/PathTracker';
import {
	createReturnCompositionState,
	type ReturnCompositionState
} from '../../utils/returnComposition';
import {
	type ExpressionEntity,
	includeInteraction,
	type LiteralValueOrUnknown,
	UNKNOWN_EXPRESSION,
	UNKNOWN_RETURN_EXPRESSION,
	UnknownValue
} from './Expression';
import { NodeBase } from './Node';

type ReturnExpression = [expression: ExpressionEntity, isPure: boolean];

export default abstract class CallExpressionBase extends NodeBase implements DeoptimizableEntity {
	declare protected interaction: NodeInteractionCalled;
	protected returnExpression: ReturnExpression | null = null;
	private isComputingReturnExpression = false;
	private wasInvalidatedWhileComputing = false;
	private deoptimizableDependentExpressions = new Set<DeoptimizableEntity>();
	private expressionsToBeDeoptimized = new Set<ExpressionEntity>();

	deoptimizeArgumentsOnInteractionAtPath(
		interaction: NodeInteraction,
		path: ObjectPath,
		recursionTracker: EntityPathTracker
	): void {
		const { args } = interaction;
		const [returnExpression, isPure] = this.getReturnExpression(recursionTracker);
		const deoptimizedExpressions = args.filter(
			expression => !!expression && expression !== UNKNOWN_EXPRESSION
		) as ExpressionEntity[];
		if (isPure) {
			for (const expression of deoptimizedExpressions) {
				this.expressionsToBeDeoptimized.add(expression);
			}
			return;
		}
		if (returnExpression === UNKNOWN_EXPRESSION) {
			for (const expression of deoptimizedExpressions) {
				expression.deoptimizePath(UNKNOWN_PATH);
			}
			return;
		}
		recursionTracker.withTrackedEntityAtPath(
			path,
			returnExpression,
			() => {
				for (const expression of deoptimizedExpressions) {
					this.expressionsToBeDeoptimized.add(expression);
				}
				returnExpression.deoptimizeArgumentsOnInteractionAtPath(
					interaction,
					path,
					recursionTracker
				);
			},
			null
		);
	}

	deoptimizeCache(): void {
		if (this.isComputingReturnExpression) {
			this.wasInvalidatedWhileComputing = true;
			return;
		}
		const { returnExpression } = this;
		if (!returnExpression || (returnExpression[0] === UNKNOWN_EXPRESSION && !returnExpression[1])) {
			return;
		}
		this.returnExpression = null;
		this.scope.context.requestTreeshakingPass();
		const { deoptimizableDependentExpressions, expressionsToBeDeoptimized } = this;
		if (deoptimizableDependentExpressions.size > 0) {
			this.deoptimizableDependentExpressions = new Set();
			for (const expression of deoptimizableDependentExpressions) {
				expression.deoptimizeCache();
			}
		}
		if (expressionsToBeDeoptimized.size > 0) {
			this.expressionsToBeDeoptimized = new Set();
			for (const expression of expressionsToBeDeoptimized) {
				expression.deoptimizePath(UNKNOWN_PATH);
			}
		}
	}

	deoptimizePath(path: ObjectPath): void {
		if (
			path.length === 0 ||
			this.scope.context.deoptimizationTracker.trackEntityAtPathAndGetIfTracked(path, this)
		) {
			return;
		}
		const [returnExpression] = this.getReturnExpression();
		if (returnExpression !== UNKNOWN_EXPRESSION) {
			returnExpression.deoptimizePath(path);
		}
	}

	getLiteralValueAtPath(
		path: ObjectPath,
		recursionTracker: EntityPathTracker,
		origin: DeoptimizableEntity
	): LiteralValueOrUnknown {
		const [returnExpression] = this.getReturnExpression(recursionTracker);
		if (returnExpression === UNKNOWN_EXPRESSION) {
			return UnknownValue;
		}
		return recursionTracker.withTrackedEntityAtPath(
			path,
			returnExpression,
			() => {
				this.deoptimizableDependentExpressions.add(origin);
				return returnExpression.getLiteralValueAtPath(path, recursionTracker, origin);
			},
			UnknownValue
		);
	}

	getReturnExpressionWhenCalledAtPath(
		path: ObjectPath,
		interaction: NodeInteractionCalled,
		recursionTracker: EntityPathTracker,
		origin: DeoptimizableEntity,
		compositionState: ReturnCompositionState
	): [expression: ExpressionEntity, isPure: boolean] {
		const returnExpression = this.getReturnExpression(recursionTracker);
		if (returnExpression[0] === UNKNOWN_EXPRESSION) {
			if (returnExpression[1]) this.deoptimizableDependentExpressions.add(origin);
			return returnExpression;
		}
		return recursionTracker.withTrackedEntityAtPath(
			path,
			returnExpression,
			() => {
				this.deoptimizableDependentExpressions.add(origin);
				const [expression, isPure] = returnExpression[0].getReturnExpressionWhenCalledAtPath(
					path,
					interaction,
					recursionTracker,
					origin,
					compositionState
				);
				return [expression, isPure || returnExpression[1]];
			},
			UNKNOWN_RETURN_EXPRESSION
		);
	}

	hasEffectsOnInteractionAtPath(
		path: ObjectPath,
		interaction: NodeInteraction,
		context: HasEffectsContext
	): boolean {
		const { type } = interaction;
		if (type === INTERACTION_CALLED) {
			const { args, withNew } = interaction;
			if (
				(withNew ? context.instantiated : context.called).trackEntityAtPathAndGetIfTracked(
					path,
					args,
					this
				)
			) {
				return false;
			}
		} else if (
			(type === INTERACTION_ASSIGNED
				? context.assigned
				: context.accessed
			).trackEntityAtPathAndGetIfTracked(path, this)
		) {
			return false;
		}
		const [returnExpression, isPure] = this.getReturnExpression();
		return (
			(type === INTERACTION_ASSIGNED || !isPure) &&
			returnExpression.hasEffectsOnInteractionAtPath(path, interaction, context)
		);
	}

	includeCallArgumentsWhenCalledAtPath(
		path: ObjectPath,
		interaction: NodeInteractionCalled,
		context: InclusionContext
	): void {
		// Mirrors deoptimizeArgumentsOnInteractionAtPath
		const [returnExpression, isPure] = this.getReturnExpression();
		if (
			isPure ||
			returnExpression === UNKNOWN_EXPRESSION ||
			context.includedCallArguments.has(returnExpression)
		) {
			includeInteraction(interaction, context);
			return;
		}
		context.includedCallArguments.add(returnExpression);
		returnExpression.includeCallArgumentsWhenCalledAtPath(path, interaction, context);
		context.includedCallArguments.delete(returnExpression);
	}

	protected getReturnExpression(
		recursionTracker: EntityPathTracker = SHARED_RECURSION_TRACKER
	): ReturnExpression {
		if (this.returnExpression) return this.returnExpression;
		if (this.isComputingReturnExpression) return UNKNOWN_RETURN_EXPRESSION;
		this.isComputingReturnExpression = true;
		let returnExpression: ReturnExpression;
		try {
			do {
				this.wasInvalidatedWhileComputing = false;
				returnExpression = this.computeReturnExpression(
					recursionTracker,
					createReturnCompositionState(this)
				);
			} while (this.wasInvalidatedWhileComputing);
		} finally {
			this.isComputingReturnExpression = false;
		}
		return (this.returnExpression = returnExpression);
	}

	protected abstract computeReturnExpression(
		recursionTracker: EntityPathTracker,
		compositionState: ReturnCompositionState
	): ReturnExpression;
}
