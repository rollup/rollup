import picomatch from 'picomatch';
import type { StringFilter, StringOrRegExp } from '../rollup/types';
import { ensureArray } from './ensureArray';
import { isAbsolute, normalize } from './path';
import process from './process';

export type PluginFilter = (input: string) => boolean;
export type TransformHookFilter = (id: string, code: string) => boolean;

interface NormalizedStringFilter {
	include?: StringOrRegExp[];
	exclude?: StringOrRegExp[];
}

const GLOB_CHARACTERS_REGEX = /[-^$*+?.()|[\]{}]/g;
const TRAILING_SLASHES_REGEX = /\/+$/;

function escapeGlobCharacters(path: string) {
	return path.replace(GLOB_CHARACTERS_REGEX, character => `\\${character}`);
}

function getMatcherString(glob: string) {
	if (glob.startsWith('**') || isAbsolute(glob)) {
		return normalize(glob);
	}

	const matcherSegments = escapeGlobCharacters(
		normalize(process.cwd()).replace(TRAILING_SLASHES_REGEX, '')
	).split('/');
	for (const globSegment of normalize(glob).split('/')) {
		if (globSegment === '..') {
			if (matcherSegments.length > 1) {
				matcherSegments.pop();
			}
		} else if (globSegment !== '.' && globSegment !== '') {
			matcherSegments.push(globSegment);
		}
	}
	return matcherSegments.join('/');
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

function createIdFilter(filter: StringFilter | undefined): PluginFilter | undefined {
	if (!filter) return;
	const { exclude, include } = normalizeFilter(filter);
	const excludeFilter = exclude?.map(patternToIdFilter);
	const includeFilter = include?.map(patternToIdFilter);
	return createFilter(excludeFilter, includeFilter);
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
