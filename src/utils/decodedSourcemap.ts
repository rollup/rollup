import { decode, encode, encodeRangeMappings } from '@jridgewell/sourcemap-codec';
import type {
	DecodedSourceMapOrMissing,
	ExistingDecodedSourceMap,
	ExistingRawSourceMap,
	IndexSourceMap,
	SourceMapInput,
	SourceMapSegment
} from '../rollup/types';
import { isAbsolute } from './path';

// While the types for SourceMapInput are what we expect to receive from plugins, there are cases
// in the wild where plugins return `{mappings: null}`, so we want this function to be a little more
// permissive on the input end so that we can normalize the output when creating the decoded sourcemap.
interface UnexpectedInput {
	mappings: null | undefined;
}

type Input = SourceMapInput | UnexpectedInput | ExistingDecodedSourceMap | undefined;
type FlatSourceMap = ExistingDecodedSourceMap | ExistingRawSourceMap;

interface CachedSourcemapData {
	encodedMappings: string | undefined;
	decodedMappings: ExistingDecodedSourceMap['mappings'] | undefined;
}

const sourceMapCache = new WeakMap<FlatSourceMap, CachedSourcemapData>();

/**
 * This clears the decoded array and falls back to the encoded string form.
 * Sourcemap mappings arrays can be very large and holding on to them for longer
 * than is necessary leads to poor heap utilization.
 */
function resetCacheToEncoded(cache: CachedSourcemapData) {
	if (cache.encodedMappings === undefined && cache.decodedMappings) {
		cache.encodedMappings = encode(cache.decodedMappings);
	}
	cache.decodedMappings = undefined;
}

export function resetSourcemapCache(
	map: ExistingDecodedSourceMap | null,
	sourcemapChain?: DecodedSourceMapOrMissing[]
) {
	if (map) {
		const cache = sourceMapCache.get(map);
		if (cache) {
			resetCacheToEncoded(cache);
		}
	}

	if (!sourcemapChain) {
		return;
	}

	for (const map of sourcemapChain) {
		if (map.missing) continue;

		resetSourcemapCache(map);
	}
}

export function decodedSourcemap(map: null | undefined): null;
export function decodedSourcemap<T extends ExistingDecodedSourceMap>(map: T): T;
export function decodedSourcemap(map: Exclude<Input, null | undefined>): ExistingDecodedSourceMap;
export function decodedSourcemap(map: Input): ExistingDecodedSourceMap | null;
export function decodedSourcemap(map: Input): ExistingDecodedSourceMap | null {
	if (!map) return null;

	if (typeof map === 'string') {
		map = JSON.parse(map) as ExistingRawSourceMap;
	}
	// A map this function already returned, e.g. one restored from the cache of a previous build, is
	// lazy. Reading its mappings below would decode it.
	if (sourceMapCache.has(map as ExistingDecodedSourceMap)) {
		return map as ExistingDecodedSourceMap;
	}
	if ('sections' in map) {
		map = flattenIndexSourceMap(map);
	}
	if (!map.mappings) {
		return {
			mappings: [],
			names: [],
			sources: [],
			version: 3
		};
	}

	const originalMappings = map.mappings;
	const isAlreadyDecoded = Array.isArray(originalMappings);
	const cache: CachedSourcemapData = {
		decodedMappings: isAlreadyDecoded ? originalMappings : undefined,
		encodedMappings: isAlreadyDecoded ? undefined : originalMappings
	};

	const decodedMap = {
		...(map as ExistingRawSourceMap | ExistingDecodedSourceMap),
		// By moving mappings behind an accessor, we can avoid unneeded computation for cases
		// where the mappings field is never actually accessed. This appears to greatly reduce
		// the overhead of sourcemap decoding in terms of both compute time and memory usage.
		get mappings() {
			if (cache.decodedMappings) {
				return cache.decodedMappings;
			}
			// If decodedMappings doesn't exist then encodedMappings should.
			// The only scenario where cache.encodedMappings should be undefined is if the map
			// this was constructed from was already decoded, or if mappings was set to a new
			// decoded string. In either case, this line shouldn't get hit.
			cache.decodedMappings = cache.encodedMappings ? decode(cache.encodedMappings) : [];
			cache.encodedMappings = undefined;
			return cache.decodedMappings;
		}
	};

	sourceMapCache.set(decodedMap, cache);

	return decodedMap;
}

export function encodeSourcemap(map: ExistingDecodedSourceMap): ExistingRawSourceMap {
	return {
		debugId: map.debugId,
		file: map.file,
		mappings: getEncodedMappings(map),
		names: map.names?.slice(),
		rangeMappings: getEncodedRangeMappings(map.rangeMappings),
		sourceRoot: map.sourceRoot,
		sources: map.sources?.slice(),
		sourcesContent: map.sourcesContent?.slice(),
		version: map.version,
		x_google_ignoreList: map.x_google_ignoreList?.slice()
	};
}

function getEncodedMappings(map: FlatSourceMap): string {
	const cache = sourceMapCache.get(map);
	if (cache) {
		return cache.encodedMappings ?? encode(cache.decodedMappings!);
	}
	const { mappings } = map;
	return typeof mappings === 'string' ? mappings : encode(mappings);
}

function areArraysEqual<T>(a: readonly T[] | undefined, b: readonly T[] | undefined): boolean {
	if (a === b) return true;
	if (!a || !b || a.length !== b.length) return false;
	for (let index = 0; index < a.length; index++) {
		if (a[index] !== b[index]) return false;
	}
	return true;
}

function getEncodedRangeMappings(
	rangeMappings: FlatSourceMap['rangeMappings']
): string | undefined {
	return Array.isArray(rangeMappings) ? encodeRangeMappings(rangeMappings) : rangeMappings;
}

export function areSourcemapsEqual(
	cachedMap: FlatSourceMap | null | undefined,
	loadMap: ExistingDecodedSourceMap | null
): boolean {
	if ((cachedMap ?? null) === loadMap) return true;
	if (!cachedMap || !loadMap) return false;
	return (
		cachedMap.debugId === loadMap.debugId &&
		cachedMap.file === loadMap.file &&
		(cachedMap.sourceRoot || '.') === (loadMap.sourceRoot || '.') &&
		getEncodedMappings(cachedMap) === getEncodedMappings(loadMap) &&
		areArraysEqual(cachedMap.sources, loadMap.sources) &&
		areArraysEqual(cachedMap.names, loadMap.names) &&
		getEncodedRangeMappings(cachedMap.rangeMappings) ===
			getEncodedRangeMappings(loadMap.rangeMappings) &&
		areArraysEqual(cachedMap.x_google_ignoreList, loadMap.x_google_ignoreList) &&
		areArraysEqual(cachedMap.sourcesContent, loadMap.sourcesContent)
	);
}

function flattenIndexSourceMap({ file, sections }: IndexSourceMap): ExistingDecodedSourceMap {
	const mappings: SourceMapSegment[][] = [];
	const names: string[] = [];
	const sources: (string | null)[] = [];
	const sourcesContent: (string | null)[] = [];
	// As when collapsing sourcemaps, sources with the same name are shared unless their contents differ
	const sourceIndicesByName = new Map<string | null, number[]>();

	for (const { map, offset } of sections) {
		const section = decodedSourcemap(map);
		const { sourceRoot } = section;
		const sourcePrefix = sourceRoot
			? sourceRoot.endsWith('/')
				? sourceRoot
				: `${sourceRoot}/`
			: '';
		const sourceIndices = section.sources.map((source, index) => {
			const name = source == null || isAbsolute(source) ? source : sourcePrefix + source;
			const content = section.sourcesContent?.[index] ?? null;
			let indices = sourceIndicesByName.get(name);
			if (!indices) {
				sourceIndicesByName.set(name, (indices = []));
			}
			let sourceIndex = indices.find(
				candidate =>
					content == null ||
					sourcesContent[candidate] == null ||
					sourcesContent[candidate] === content
			);
			if (sourceIndex === undefined) {
				sourceIndex = sources.push(name) - 1;
				sourcesContent.push(content);
				indices.push(sourceIndex);
			} else {
				sourcesContent[sourceIndex] ??= content;
			}
			return sourceIndex;
		});
		const namesOffset = names.length;
		for (const name of section.names ?? []) {
			names.push(name);
		}
		for (const [lineIndex, line] of section.mappings.entries()) {
			const generatedLine = offset.line + lineIndex;
			while (mappings.length <= generatedLine) {
				mappings.push([]);
			}
			// Only the first line of a section starts at the column offset
			const columnOffset = lineIndex === 0 ? offset.column : 0;
			for (const segment of line) {
				const flatSegment = segment.slice() as SourceMapSegment;
				flatSegment[0] += columnOffset;
				if (flatSegment.length !== 1) {
					flatSegment[1] = sourceIndices[flatSegment[1]];
					if (flatSegment.length === 5) {
						flatSegment[4] += namesOffset;
					}
				}
				mappings[generatedLine].push(flatSegment);
			}
		}
	}

	return {
		file,
		mappings,
		names,
		sources,
		sourcesContent,
		version: 3
	};
}
