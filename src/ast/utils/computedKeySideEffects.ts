import { NOOP_DEOPTIMIZABLE_ENTITY } from '../DeoptimizableEntity';
import type { ExpressionEntity, LiteralValueOrUnknown } from '../nodes/shared/Expression';
import {
	UnknownBigIntValue,
	UnknownFalsyValue,
	UnknownObjectValue
} from '../nodes/shared/Expression';
import { EMPTY_PATH, isAnyWellKnown, SHARED_RECURSION_TRACKER } from './PathTracker';

const isKnownPrimitive = (value: LiteralValueOrUnknown): boolean =>
	typeof value === 'string' ||
	typeof value === 'number' ||
	typeof value === 'boolean' ||
	value === null ||
	value === undefined ||
	value === UnknownBigIntValue ||
	value === UnknownFalsyValue ||
	isAnyWellKnown(value);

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
	if (keyValue === UnknownObjectValue) {
		return true;
	}
	return propertyReadSideEffects === 'always' && !isKnownPrimitive(keyValue);
}
