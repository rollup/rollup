import UNASSIGNED from '../../utils/unassigned';
import type { DeoptimizableEntity } from '../DeoptimizableEntity';
import type { NodeInteractionCalled } from '../NodeInteractions';
import { type ExpressionEntity, UNKNOWN_RETURN_EXPRESSION } from '../nodes/shared/Expression';
import { PathMap } from './PathMap';
import type { ObjectPath } from './PathTracker';

type ComposedReturn = [expression: ExpressionEntity, isPure: boolean];

/**
 * Per query memoization for getReturnExpressionWhenCalledAtPath to avoid
 * exponential performance and memory impact when using recursive structures
 * with many returns and conditionals expressions.
 *
 * A state belongs to one computation with one origin. Whenever a deoptimization
 * changes something the result depended on, that origin is notified via the
 * regular deoptimization tracking, which causes the persistent caches that own
 * composition states to discard the result and retry with a fresh state.
 */
export interface ReturnCompositionState {
	memo: Map<ExpressionEntity, Map<NodeInteractionCalled, PathMap<ComposedReturn>>> | null;
	readonly origin: DeoptimizableEntity;
}

export const createReturnCompositionState = (
	origin: DeoptimizableEntity
): ReturnCompositionState => ({
	memo: null,
	origin
});

export function memoizeReturnComposition(
	state: ReturnCompositionState,
	owner: ExpressionEntity,
	path: ObjectPath,
	interaction: NodeInteractionCalled,
	origin: DeoptimizableEntity,
	computeComposition: (state: ReturnCompositionState) => ComposedReturn
): ComposedReturn {
	if (origin !== state.origin) return computeComposition(state);
	let interactionsByOwner = state.memo?.get(owner);
	if (!interactionsByOwner) {
		interactionsByOwner = new Map();
		(state.memo ??= new Map()).set(owner, interactionsByOwner);
	}
	let pathsByInteraction = interactionsByOwner.get(interaction);
	if (!pathsByInteraction) {
		pathsByInteraction = new PathMap<ComposedReturn>();
		interactionsByOwner.set(interaction, pathsByInteraction);
	}
	const entry = pathsByInteraction.at(path);
	if (entry.value !== UNASSIGNED) return entry.value;
	entry.value = UNKNOWN_RETURN_EXPRESSION;
	return (entry.value = computeComposition(state));
}
