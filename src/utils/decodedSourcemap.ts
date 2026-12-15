import {
	decode,
	decodeRangeMappings,
	encode,
	encodeRangeMappings
} from '@jridgewell/sourcemap-codec';
import type {
	DecodedSourceMapOrMissing,
	ExistingDecodedSourceMap,
	ExistingRawSourceMap,
	IndexSourceMap,
	SourceMapInput,
	SourceMapSegment,
	TransformModuleJSON
} from '../rollup/types';
import { isAbsolute } from './path';

// While the types for SourceMapInput are what we expect to receive from plugins, there are cases
// in the wild where plugins return `{mappings: null}`, so we want this function to be a little more
// permissive on the input end so that we can normalize the output when creating the decoded sourcemap.
interface UnexpectedInput {
	mappings: null | undefined;
}

type Input = SourceMapInput | UnexpectedInput | ExistingDecodedSourceMap | undefined;
type TrackedLoadSourcemap = Exclude<TransformModuleJSON['loadSourcemap'], false | null | undefined>;

interface CachedSourcemapData {
	encodedMappings: string | undefined;
	decodedMappings: ExistingDecodedSourceMap['mappings'] | undefined;
	encodedRangeMappings: string | undefined;
	decodedRangeMappings: number[][] | undefined;
}

const sourceMapCache = new WeakMap<ExistingDecodedSourceMap, CachedSourcemapData>();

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
	if (cache.encodedRangeMappings === undefined && cache.decodedRangeMappings) {
		cache.encodedRangeMappings = encodeRangeMappings(cache.decodedRangeMappings);
	}
	cache.decodedRangeMappings = undefined;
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

	const { rangeMappings, ...existingMap } = map as ExistingRawSourceMap | ExistingDecodedSourceMap;
	const originalMappings = existingMap.mappings;
	const isAlreadyDecoded = Array.isArray(originalMappings);
	const cache: CachedSourcemapData = {
		decodedMappings: isAlreadyDecoded ? originalMappings : undefined,
		decodedRangeMappings: Array.isArray(rangeMappings) ? rangeMappings : undefined,
		encodedMappings: isAlreadyDecoded ? undefined : originalMappings,
		encodedRangeMappings: typeof rangeMappings === 'string' ? rangeMappings : undefined
	};

	const decodedMap: ExistingDecodedSourceMap = {
		...existingMap,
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
	if (cache.encodedRangeMappings || cache.decodedRangeMappings) {
		Object.defineProperty(decodedMap, 'rangeMappings', {
			enumerable: true,
			get() {
				cache.decodedRangeMappings ??= decodeRangeMappings(
					cache.encodedRangeMappings!
				) as number[][];
				cache.encodedRangeMappings = undefined;
				return cache.decodedRangeMappings;
			}
		});
	}

	sourceMapCache.set(decodedMap, cache);

	return decodedMap;
}

export function getLoadSourcemapForCache(map: ExistingDecodedSourceMap): TrackedLoadSourcemap {
	return {
		mappings: getEncodedMappings(map),
		names: map.names?.slice(),
		sourceRoot: map.sourceRoot,
		sources: map.sources?.slice(),
		sourcesContent: map.sourcesContent?.slice()
	};
}

function getEncodedMappings(map: ExistingDecodedSourceMap): string {
	const cache = sourceMapCache.get(map);
	if (cache) {
		return cache.encodedMappings ?? encode(cache.decodedMappings!);
	}
	return encode(map.mappings);
}

function areArraysEqual<T>(a: readonly T[] | undefined, b: readonly T[] | undefined): boolean {
	if (a === b) return true;
	if (!a || !b || a.length !== b.length) return false;
	for (let index = 0; index < a.length; index++) {
		// JSON turns undefined entries and holes in sourcemap arrays into null.
		if ((a[index] ?? null) !== (b[index] ?? null)) return false;
	}
	return true;
}

// Compare only the fields that Rollup uses to combine sourcemaps.
export function areSourcemapsEqual(
	cachedMap: TrackedLoadSourcemap | null,
	loadMap: ExistingDecodedSourceMap | null
): boolean {
	if (cachedMap === loadMap) return true;
	if (!cachedMap || !loadMap) return false;
	return (
		(cachedMap.sourceRoot || '.') === (loadMap.sourceRoot || '.') &&
		cachedMap.mappings === getEncodedMappings(loadMap) &&
		areArraysEqual(cachedMap.sources, loadMap.sources) &&
		areArraysEqual(cachedMap.names, loadMap.names) &&
		areArraysEqual(cachedMap.sourcesContent, loadMap.sourcesContent)
	);
}

function flattenIndexSourceMap({ file, sections }: IndexSourceMap): ExistingDecodedSourceMap {
	const mappings: SourceMapSegment[][] = [];
	const rangeMappings: number[][] = [];
	let hasRangeMappings = false;
	let previousSectionEndsInRange = false;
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
		const sectionRangeMappings = section.rangeMappings;
		const growTo = (lineCount: number) => {
			while (mappings.length < lineCount) {
				mappings.push([]);
				rangeMappings.push([]);
			}
		};
		// A range runs until the next segment, so it must not run into this section
		if (previousSectionEndsInRange && section.mappings[0]?.[0]?.[0] !== 0) {
			growTo(offset.line + 1);
			mappings[offset.line].push([offset.column]);
		}
		previousSectionEndsInRange = false;
		for (const [lineIndex, line] of section.mappings.entries()) {
			const generatedLine = offset.line + lineIndex;
			growTo(generatedLine + 1);
			const flatLine = mappings[generatedLine];
			const segmentsBeforeSection = flatLine.length;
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
				flatLine.push(flatSegment);
			}
			const rangeStarts = sectionRangeMappings?.[lineIndex] ?? [];
			for (const index of rangeStarts) {
				rangeMappings[generatedLine].push(index + segmentsBeforeSection);
			}
			if (line.length > 0) {
				previousSectionEndsInRange = rangeStarts.includes(line.length - 1);
				hasRangeMappings ||= rangeStarts.length > 0;
			}
		}
	}

	return {
		file,
		mappings,
		names,
		...(hasRangeMappings && { rangeMappings }),
		sources,
		sourcesContent,
		version: 3
	};
}
