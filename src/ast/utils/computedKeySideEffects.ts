import { NOOP_DEOPTIMIZABLE_ENTITY } from '../DeoptimizableEntity';
import type { ExpressionEntity } from '../nodes/shared/Expression';
import { isKnownNonConstructorObject, isKnownNonNullPrimitive } from '../nodes/shared/Expression';
import { EMPTY_PATH, SHARED_RECURSION_TRACKER } from './PathTracker';

export function computedKeyHasConversionSideEffects(
	key: ExpressionEntity,
	propertyReadSideEffects: boolean | 'always'
): boolean {
	if (!propertyReadSideEffects) {
		return false;
	}
	const keyValue = key.getLiteralValueAtPath(
		EMPTY_PATH,
		SHARED_RECURSION_TRACKER,
		NOOP_DEOPTIMIZABLE_ENTITY
	);
	if (isKnownNonConstructorObject(keyValue)) {
		return true;
	}
	return (
		propertyReadSideEffects === 'always' && keyValue !== null && !isKnownNonNullPrimitive(keyValue)
	);
}
