import picomatch from 'picomatch';
import type { StringFilter, StringOrRegExp } from '../rollup/types';
import { ensureArray } from './ensureArray';
import { isAbsolute, normalize, resolve } from './path';
import process from './process';

export type PluginFilter = (input: string) => boolean;
export type TransformHookFilter = (id: string, code: string) => boolean;

interface NormalizedStringFilter {
	include?: StringOrRegExp[];
	exclude?: StringOrRegExp[];
}

const DRIVE_PREFIX_REGEX = /^[A-Za-z]:/;
const GLOB_CHARACTERS_REGEX = /[-^$*+?.()|[\]{}]/g;
const VIRTUAL_MODULE_MARKER = '\0';

function countWrittenSegments(normalizedGlob: string) {
	let writtenSegmentCount = 0;
	// A drive-relative pattern glues the drive to its first segment.
	for (const segment of normalizedGlob.replace(DRIVE_PREFIX_REGEX, '').split('/')) {
		if (segment === '..') {
			writtenSegmentCount = Math.max(writtenSegmentCount - 1, 0);
		} else if (segment !== '.' && segment !== '') {
			writtenSegmentCount++;
		}
	}
	return writtenSegmentCount;
}

function escapeGlobCharacters(pathSegment: string) {
	return pathSegment.replace(GLOB_CHARACTERS_REGEX, '\\$&');
}

function getMatcherString(glob: string) {
	if (glob.startsWith('**') || isAbsolute(glob)) {
		return normalize(glob);
	}

	const normalizedGlob = normalize(glob);
	// Resolve against the native cwd (backslashes are valid in POSIX names),
	// then escape after normalizing (`\` is both a glob escape and a Windows separator).
	// Surviving pattern segments form the tail; cwd segments before them are matched literally.
	const matcherSegments = normalize(resolve(process.cwd(), normalizedGlob)).split('/');
	const inheritedSegmentCount = matcherSegments.length - countWrittenSegments(normalizedGlob);
	return matcherSegments
		.map((segment, index) =>
			index < inheritedSegmentCount ? escapeGlobCharacters(segment) : segment
		)
		.join('/');
}

function patternToIdFilter(pattern: StringOrRegExp): PluginFilter {
	if (pattern instanceof RegExp) {
		return (id: string) => {
			const normalizedId = normalize(id);
			const result = pattern.test(normalizedId);
			pattern.lastIndex = 0;
			return result;
		};
	}
	const matcher = picomatch(getMatcherString(pattern), { dot: true });
	return (id: string) => {
		const normalizedId = normalize(id);
		return matcher(normalizedId);
	};
}

function patternToCodeFilter(pattern: StringOrRegExp): PluginFilter {
	if (pattern instanceof RegExp) {
		return (code: string) => {
			const result = pattern.test(code);
			pattern.lastIndex = 0;
			return result;
		};
	}
	return (code: string) => code.includes(pattern);
}

function createFilter(
	exclude: PluginFilter[] | undefined,
	include: PluginFilter[] | undefined
): PluginFilter | undefined {
	if (!exclude && !include) {
		return;
	}

	return input => {
		if (exclude?.some(filter => filter(input))) {
			return false;
		}
		if (include?.some(filter => filter(input))) {
			return true;
		}
		return !(include && include.length > 0);
	};
}

function normalizeFilter(filter: StringFilter): NormalizedStringFilter {
	if (typeof filter === 'string' || filter instanceof RegExp) {
		return {
			include: [filter]
		};
	}
	if (Array.isArray(filter)) {
		return {
			include: filter
		};
	}
	return {
		exclude: filter.exclude ? ensureArray(filter.exclude) : undefined,
		include: filter.include ? ensureArray(filter.include) : undefined
	};
}

function isVirtualModuleId(id: string) {
	return id.includes(VIRTUAL_MODULE_MARKER);
}

function createIdFilter(filter: StringFilter | undefined): PluginFilter | undefined {
	if (!filter) return;
	const { exclude, include } = normalizeFilter(filter);
	const excludeFilter = exclude?.map(patternToIdFilter);
	const includeFilter = include?.map(patternToIdFilter);
	const matchesPatterns = createFilter(excludeFilter, includeFilter);
	return id => !isVirtualModuleId(id) && (!matchesPatterns || matchesPatterns(id));
}

function createCodeFilter(filter: StringFilter | undefined): PluginFilter | undefined {
	if (!filter) return;
	const { exclude, include } = normalizeFilter(filter);
	const excludeFilter = exclude?.map(patternToCodeFilter);
	const includeFilter = include?.map(patternToCodeFilter);
	return createFilter(excludeFilter, includeFilter);
}

export function createFilterForId(filter: StringFilter | undefined): PluginFilter | undefined {
	const filterFunction = createIdFilter(filter);
	return filterFunction ? id => !!filterFunction(id) : undefined;
}

export function createFilterForTransform(
	idFilter: StringFilter | undefined,
	codeFilter: StringFilter | undefined
): TransformHookFilter | undefined {
	if (!idFilter && !codeFilter) return;
	const idFilterFunction = createIdFilter(idFilter);
	const codeFilterFunction = createCodeFilter(codeFilter);
	return (id, code) => {
		let fallback = true;
		if (idFilterFunction) {
			fallback &&= idFilterFunction(id);
		}
		if (!fallback) {
			return false;
		}

		if (codeFilterFunction) {
			fallback &&= codeFilterFunction(code);
		}
		return fallback;
	};
}
