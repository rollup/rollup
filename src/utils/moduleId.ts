import type { PartialResolvedId, UniqueModuleId } from '../rollup/types';
import { error, logConflictingModuleAttributes } from './logs';

export interface NormalizedModuleId {
	id: string;
	rawId: string;
	attributes?: Record<string, string>;
}

const ATTRIBUTES_MARKER_LENGTH = '&attributes='.length;

export function generateIdByRawIdAndAttributes(
	rawId: string,
	attributes?: Record<string, string>
): string {
	if (!attributes || Object.keys(attributes).length === 0) {
		return rawId;
	}
	const sortedAttributes = Object.fromEntries(
		Object.entries(attributes).sort(([firstKey], [secondKey]) =>
			firstKey < secondKey ? -1 : firstKey > secondKey ? 1 : 0
		)
	);
	return `${rawId}${rawId.includes('?') ? '&' : '?'}attributes=${encodeURIComponent(
		JSON.stringify(sortedAttributes)
	)}`;
}

export function normalizeModuleId(moduleId: UniqueModuleId): string {
	if (typeof moduleId === 'object') {
		return generateIdByRawIdAndAttributes(moduleId.rawId, moduleId.attributes);
	}
	return moduleId;
}

export function normalizeModuleIdToObject(moduleId: UniqueModuleId): NormalizedModuleId {
	if (typeof moduleId === 'object') {
		return {
			...moduleId,
			id: generateIdByRawIdAndAttributes(moduleId.rawId, moduleId.attributes)
		};
	}
	const { rawId, attributes } = getRawIdAndAttributes(moduleId);
	return { attributes, id: moduleId, rawId };
}

export function normalizeModuleIdAndAttributes(
	moduleId: UniqueModuleId,
	attributes: Record<string, string> | null | undefined
): Omit<NormalizedModuleId, 'id'> {
	const normalizedModuleId = normalizeModuleIdToObject(moduleId);
	if (!attributes) {
		return normalizedModuleId;
	}
	const { attributes: idAttributes, id, rawId } = normalizedModuleId;
	if (!idAttributes) {
		return { attributes, rawId };
	}
	if (id !== generateIdByRawIdAndAttributes(rawId, attributes)) {
		return error(logConflictingModuleAttributes(rawId, idAttributes, attributes));
	}
	return normalizedModuleId;
}

export function normalizeResolveIdObject<T extends PartialResolvedId>(resolveIdResult: T): T {
	if (typeof resolveIdResult.id !== 'string' || !resolveIdResult.id.includes('attributes=')) {
		return resolveIdResult;
	}
	const { attributes, rawId } = normalizeModuleIdAndAttributes(
		resolveIdResult.id,
		resolveIdResult.attributes
	);
	if (rawId === resolveIdResult.id && attributes === resolveIdResult.attributes) {
		return resolveIdResult;
	}
	return { ...resolveIdResult, attributes, id: rawId };
}

export function normalizeResolveIdResult(
	resolveIdResult: string | false | PartialResolvedId
): string | false | PartialResolvedId {
	if (typeof resolveIdResult === 'string') {
		if (!resolveIdResult.includes('attributes=')) {
			return resolveIdResult;
		}
		const { attributes, rawId } = normalizeModuleIdToObject(resolveIdResult);
		return attributes ? { attributes, id: rawId } : rawId;
	}
	if (!resolveIdResult) {
		return resolveIdResult;
	}
	return normalizeResolveIdObject(resolveIdResult);
}

function getRawIdAndAttributes(id: string): Omit<NormalizedModuleId, 'id'> {
	const attributesMarkerIndex = Math.max(
		id.lastIndexOf('?attributes='),
		id.lastIndexOf('&attributes=')
	);
	if (attributesMarkerIndex === -1) {
		return { rawId: id };
	}
	try {
		const rawId = id.slice(0, attributesMarkerIndex);
		const attributes: unknown = JSON.parse(
			decodeURIComponent(id.slice(attributesMarkerIndex + ATTRIBUTES_MARKER_LENGTH))
		);
		if (
			isAttributesRecord(attributes) &&
			generateIdByRawIdAndAttributes(rawId, attributes) === id
		) {
			return { attributes, rawId };
		}
	} catch {
		// fall through to treat the id as opaque
	}
	return { rawId: id };
}

export function isAttributesRecord(attributes: unknown): attributes is Record<string, string> {
	return (
		typeof attributes === 'object' &&
		attributes !== null &&
		!Array.isArray(attributes) &&
		Object.values(attributes).every(attribute => typeof attribute === 'string')
	);
}
