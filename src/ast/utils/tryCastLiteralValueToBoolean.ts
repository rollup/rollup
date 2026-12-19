import type { LiteralValueOrUnknown } from '../nodes/shared/Expression';
import { UnknownFalsyValue, UnknownTruthyValue, UnknownValue } from '../nodes/shared/Expression';

export function tryCastLiteralValueToBoolean(
	literalValue: LiteralValueOrUnknown
): boolean | typeof UnknownValue {
	if (typeof literalValue === 'symbol') {
		if (literalValue === UnknownFalsyValue) {
			return false;
		}
		if (literalValue === UnknownTruthyValue) {
			return true;
		}
		return UnknownValue;
	}
	return !!literalValue;
}

export function mergeLiteralValues(
	first: LiteralValueOrUnknown,
	second: LiteralValueOrUnknown
): LiteralValueOrUnknown {
	if (Object.is(first, second)) return first;
	const firstTruthiness = tryCastLiteralValueToBoolean(first);
	if (firstTruthiness === UnknownValue) return UnknownValue;
	const secondTruthiness = tryCastLiteralValueToBoolean(second);
	if (firstTruthiness !== secondTruthiness) return UnknownValue;
	return firstTruthiness ? UnknownTruthyValue : UnknownFalsyValue;
}
