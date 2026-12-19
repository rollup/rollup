import UNASSIGNED from '../../../utils/unassigned';
import type { DeoptimizableEntity } from '../../DeoptimizableEntity';
import type { HasEffectsContext, InclusionContext } from '../../ExecutionContext';
import type { NodeInteraction, NodeInteractionCalled } from '../../NodeInteractions';
import { PathMap } from '../../utils/PathMap';
import type { EntityPathTracker, ObjectPath } from '../../utils/PathTracker';
import {
	memoizeReturnComposition,
	type ReturnCompositionState
} from '../../utils/returnComposition';
import type { ReturnReachability } from '../../utils/ReturnReachability';
import { mergeLiteralValues } from '../../utils/tryCastLiteralValueToBoolean';
import {
	ExpressionEntity,
	type LiteralValueOrUnknown,
	UNKNOWN_EXPRESSION,
	UNKNOWN_RETURN_EXPRESSION,
	UnknownValue
} from './Expression';

export interface ReturnExpressionEntry {
	expression: ExpressionEntity;
	reachability: ReturnReachability | null;
}

interface MultiExpressionEntry {
	expression: ExpressionEntity;
	reachabilities: Set<ReturnReachability>;
}

export class MultiExpression extends ExpressionEntity implements DeoptimizableEntity {
	private literalValues: PathMap<LiteralValueOrUnknown> | null = null;
	private invalidations = 0;
	private dependentEntities: Set<DeoptimizableEntity> | null = null;
	private deoptimizedArguments: WeakMap<NodeInteraction, PathMap<true>> | null = null;
	private includedCallArguments: WeakMap<
		InclusionContext,
		WeakMap<NodeInteractionCalled, PathMap<true>>
	> | null = null;
	private constructor(private readonly entries: readonly MultiExpressionEntry[]) {
		super();
	}

	/**
	 * Flattens nested multi-expressions and removes duplicates so that
	 * repeated composition cannot grow the expression structure unboundedly;
	 * a single remaining expression is returned directly.
	 */
	static of(expressions: readonly ExpressionEntity[]): ExpressionEntity {
		return MultiExpression.create(
			expressions.map(expression => ({ expression, reachability: null }))
		);
	}

	static ofReturnExpressions(
		returnExpressions: readonly ReturnExpressionEntry[]
	): ExpressionEntity {
		return MultiExpression.create(returnExpressions);
	}

	private static create(entries: readonly ReturnExpressionEntry[]): ExpressionEntity {
		const flattened: MultiExpressionEntry[] = [];
		const entriesByExpression = new Map<ExpressionEntity, MultiExpressionEntry>();

		const addEntry = (
			expression: ExpressionEntity,
			reachability: ReturnReachability | null
		): void => {
			let entry = entriesByExpression.get(expression);
			if (!entry) {
				entry = {
					expression,
					reachabilities: new Set(reachability ? [reachability] : undefined)
				};
				entriesByExpression.set(expression, entry);
				flattened.push(entry);
			} else if (reachability) {
				if (entry.reachabilities.size > 0) {
					entry.reachabilities.add(reachability);
				}
			} else {
				entry.reachabilities.clear();
			}
		};

		for (const { expression, reachability } of entries) {
			if (expression instanceof MultiExpression) {
				for (const nestedEntry of expression.entries) {
					if (nestedEntry.reachabilities.size > 0) {
						for (const nestedReachability of nestedEntry.reachabilities) {
							addEntry(nestedEntry.expression, nestedReachability);
						}
					} else {
						addEntry(nestedEntry.expression, null);
					}
				}
			} else {
				addEntry(expression, reachability);
			}
		}

		if (flattened.length === 0) return UNKNOWN_EXPRESSION;
		if (flattened.length === 1 && flattened[0].reachabilities.size === 0) {
			return flattened[0].expression;
		}
		return new MultiExpression(flattened);
	}

	deoptimizeArgumentsOnInteractionAtPath(
		interaction: NodeInteraction,
		path: ObjectPath,
		recursionTracker: EntityPathTracker
	): void {
		const deoptimizedArguments = (this.deoptimizedArguments ??= new WeakMap());
		let paths = deoptimizedArguments.get(interaction);
		if (!paths) {
			paths = new PathMap<true>();
			deoptimizedArguments.set(interaction, paths);
		}
		const entry = paths.at(path);
		if (entry.value === true) return;
		entry.value = true;
		for (const { expression } of this.entries) {
			expression.deoptimizeArgumentsOnInteractionAtPath(interaction, path, recursionTracker);
		}
	}

	invalidateLiteralCache(): void {
		this.invalidations++;
		this.literalValues = null;
	}

	deoptimizeCache(): void {
		this.invalidateLiteralCache();
		const { dependentEntities } = this;
		this.dependentEntities = null;
		if (dependentEntities) {
			for (const entity of dependentEntities) {
				entity.deoptimizeCache();
			}
		}
	}

	deoptimizePath(path: ObjectPath): void {
		for (const { expression } of this.entries) {
			expression.deoptimizePath(path);
		}
	}

	getLiteralValueAtPath(
		path: ObjectPath,
		recursionTracker: EntityPathTracker,
		origin: DeoptimizableEntity
	): LiteralValueOrUnknown {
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

	private doGetLiteralValueAtPath(
		path: ObjectPath,
		recursionTracker: EntityPathTracker
	): LiteralValueOrUnknown {
		let value: LiteralValueOrUnknown = UnknownValue;
		for (const entry of this.entries) {
			const reachability = this.getEntryReachability(entry);
			if (reachability === 'unreached') continue;
			if (reachability === 'unanalysed') return UnknownValue;

			const expressionValue = entry.expression.getLiteralValueAtPath(path, recursionTracker, this);
			if (expressionValue === UnknownValue) return UnknownValue;

			if (value === UnknownValue) {
				value = expressionValue;
				continue;
			}

			value = mergeLiteralValues(value, expressionValue);
			if (value === UnknownValue) return UnknownValue;
		}

		return value;
	}

	getReturnExpressionWhenCalledAtPath(
		path: ObjectPath,
		interaction: NodeInteractionCalled,
		recursionTracker: EntityPathTracker,
		origin: DeoptimizableEntity,
		compositionState: ReturnCompositionState
	): [expression: ExpressionEntity, isPure: boolean] {
		if (origin !== this) (this.dependentEntities ??= new Set()).add(origin);
		return memoizeReturnComposition(compositionState, this, path, interaction, origin, state => {
			let pure = true;
			const returnExpressions: ExpressionEntity[] = [];
			for (const entry of this.entries) {
				const reachability = this.getEntryReachability(entry);
				if (reachability === 'unreached') continue;
				if (reachability === 'unanalysed') return UNKNOWN_RETURN_EXPRESSION;
				const [returnExpression, isPure] = entry.expression.getReturnExpressionWhenCalledAtPath(
					path,
					interaction,
					recursionTracker,
					origin,
					state
				);
				pure &&= isPure;
				returnExpressions.push(returnExpression);
			}
			if (returnExpressions.length === 0) return UNKNOWN_RETURN_EXPRESSION;
			return [MultiExpression.of(returnExpressions), pure];
		});
	}

	hasEffectsOnInteractionAtPath(
		path: ObjectPath,
		interaction: NodeInteraction,
		context: HasEffectsContext
	): boolean {
		for (const entry of this.entries) {
			const reachability = this.getEntryReachability(entry);
			if (reachability === 'unreached') continue;
			if (reachability === 'unanalysed') return true;
			if (entry.expression.hasEffectsOnInteractionAtPath(path, interaction, context)) {
				return true;
			}
		}
		return false;
	}

	includeCallArgumentsWhenCalledAtPath(
		path: ObjectPath,
		interaction: NodeInteractionCalled,
		context: InclusionContext
	): void {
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
		const entry = paths.at(path);
		if (entry.value === true) return;
		entry.value = true;
		for (const { expression } of this.entries) {
			expression.includeCallArgumentsWhenCalledAtPath(path, interaction, context);
		}
	}

	private getEntryReachability(
		entry: MultiExpressionEntry
	): 'reached' | 'unreached' | 'unanalysed' {
		if (entry.reachabilities.size === 0) return 'reached';
		let reached = false;
		let unanalysed = false;
		for (const reachability of entry.reachabilities) {
			if (reachability.isReached(this)) reached = true;
			if (reachability.isUnanalysedWithMutations()) unanalysed = true;
		}
		if (!reached) return 'unreached';
		return unanalysed ? 'unanalysed' : 'reached';
	}
}
