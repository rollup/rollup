import { childNodeKeys } from '../childNodeKeys';
import Identifier from '../nodes/Identifier';
import FunctionBase from '../nodes/shared/FunctionBase';
import LocalVariable from '../variables/LocalVariable';

export function containsLocalVariableReference(value: unknown): boolean {
	if (value instanceof Identifier) {
		return value.variable instanceof LocalVariable;
	}
	if (value instanceof FunctionBase) {
		return false;
	}
	if (Array.isArray(value)) {
		for (const item of value) {
			if (containsLocalVariableReference(item)) return true;
		}
		return false;
	}
	if (value && typeof value === 'object' && 'type' in value) {
		const childKeys = childNodeKeys[value.type as keyof typeof childNodeKeys];
		for (const key of childKeys || []) {
			if (containsLocalVariableReference((value as Record<string, unknown>)[key])) return true;
		}
	}
	return false;
}
