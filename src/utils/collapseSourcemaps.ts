import { type DecodedSourceMap, SourceMap } from 'magic-string';
import type Module from '../Module';
import type {
	DecodedSourceMapOrMissing,
	ExistingDecodedSourceMap,
	LogHandler,
	SourceMapSegment
} from '../rollup/types';
import { decodedSourcemap, resetSourcemapCache } from './decodedSourcemap';
import { LOGLEVEL_WARN } from './logging';
import { error, logConflictingSourcemapSources, logSourcemapBroken } from './logs';
import { basename, dirname, relative, resolve } from './path';

class Source {
	readonly content: string | null;
	readonly filename: string;
	isOriginal = true;

	constructor(filename: string, content: string | null) {
		this.filename = filename;
		this.content = content;
	}

	traceSegment(line: number, column: number, name: string): SourceMapSegmentObject {
		return { column, line, name, source: this };
	}

	traceRange({ start, generatedStart, name }: TracedRange, output: CollapsedMappings): void {
		output.addSegment(
			generatedStart.line,
			generatedStart.column,
			{ column: start.column, line: start.line, name, source: this },
			true
		);
	}
}

interface Position {
	column: number;
	line: number;
}

// `[start, end)` is in the traced map's generated code, `generatedStart` in the outermost one
interface TracedRange {
	end: Position;
	generatedStart: Position;
	name: string;
	start: Position;
}

interface SourceMapSegmentObject {
	column: number;
	line: number;
	name: string;
	source: Source;
}

class CollapsedMappings {
	readonly mappings: SourceMapSegment[][] = [];
	readonly names: string[] = [];
	readonly rangeMappings: number[][] | undefined;
	readonly sources: string[] = [];
	readonly sourcesContent: (string | null)[] = [];
	private lastSegmentHasSource = false;
	private lastSegmentIsRange = false;
	private lastSegmentLine = -1;
	private readonly nameIndexMap = new Map<string, number>();
	private readonly sourceIndexMap = new Map<string, number>();

	constructor(lineCount: number, withRangeMappings: boolean) {
		this.rangeMappings = withRangeMappings ? [] : undefined;
		this.growTo(lineCount);
	}

	addSegment(
		generatedLine: number,
		generatedColumn: number,
		traced: SourceMapSegmentObject | null,
		isRange: boolean
	): void {
		if (!traced) {
			this.endPreviousMapping(generatedLine, generatedColumn);
			return;
		}
		const {
			column,
			line,
			name,
			source: { content, filename }
		} = traced;
		let sourceIndex = this.sourceIndexMap.get(filename);
		if (sourceIndex === undefined) {
			sourceIndex = this.sources.length;
			this.sources.push(filename);
			this.sourceIndexMap.set(filename, sourceIndex);
			this.sourcesContent[sourceIndex] = content;
		} else if (this.sourcesContent[sourceIndex] == null) {
			this.sourcesContent[sourceIndex] = content;
		} else if (content != null && this.sourcesContent[sourceIndex] !== content) {
			return error(logConflictingSourcemapSources(filename));
		}

		const segment: SourceMapSegment = [generatedColumn, sourceIndex, line, column];
		if (name) {
			let nameIndex = this.nameIndexMap.get(name);
			if (nameIndex === undefined) {
				nameIndex = this.names.length;
				this.names.push(name);
				this.nameIndexMap.set(name, nameIndex);
			}
			(segment as SourceMapSegment)[4] = nameIndex;
		}
		this.push(generatedLine, segment, isRange);
	}

	// Without range mappings, untraceable positions are left out. With them, a
	// mapping that would extend over the position is ended there.
	endPreviousMapping(generatedLine: number, generatedColumn: number): void {
		if (
			!this.rangeMappings ||
			!this.lastSegmentHasSource ||
			(!this.lastSegmentIsRange && this.lastSegmentLine !== generatedLine)
		) {
			return;
		}
		this.push(generatedLine, [generatedColumn], false);
	}

	private push(line: number, segment: SourceMapSegment, isRange: boolean): void {
		this.growTo(line + 1);
		const segments = this.mappings[line];
		segments.push(segment);
		const isWrittenAsRange = isRange && this.rangeMappings !== undefined;
		if (isWrittenAsRange) this.rangeMappings![line].push(segments.length - 1);
		this.lastSegmentHasSource = segment.length > 1;
		this.lastSegmentIsRange = isWrittenAsRange;
		this.lastSegmentLine = line;
	}

	private growTo(lineCount: number): void {
		while (this.mappings.length < lineCount) {
			this.mappings.push([]);
			this.rangeMappings?.push([]);
		}
	}
}

class Link {
	readonly mappings: readonly SourceMapSegment[][];
	readonly names: readonly string[];
	readonly rangeMappings: readonly (readonly number[])[] | undefined;
	readonly sources: (Source | Link | null)[];
	private rangeLinesCoveringLineStarts: Int32Array | undefined;
	private rangeStarts: Set<SourceMapSegment> | undefined;

	constructor(
		map: {
			mappings: readonly SourceMapSegment[][];
			names: readonly string[];
			rangeMappings?: readonly (readonly number[])[] | undefined;
		},
		sources: (Source | Link | null)[]
	) {
		this.sources = sources;
		this.names = map.names;
		this.mappings = map.mappings;
		this.rangeMappings = map.rangeMappings;
	}

	// Ranges are always traced over their whole stretch, but only written as
	// ranges with `withRangeMappings`.
	traceMappings(withRangeMappings: boolean) {
		const output = new CollapsedMappings(this.mappings.length, withRangeMappings);
		const { mappings } = this;

		for (let line = 0; line < mappings.length; line++) {
			const segments = mappings[line];
			for (let index = 0; index < segments.length; index++) {
				const segment = segments[index];
				if (this.isRangeStart(segment)) {
					const start = { column: segment[0], line };
					const end = getNextSegmentPosition(mappings, line, index);
					this.traceRangeMapping(segment, line, start, end, start, '', output);
				} else {
					this.tracePointMapping(segment, line, segment[0], '', output);
				}
			}
		}

		const { names, rangeMappings, sources, sourcesContent } = output;
		return { mappings: output.mappings, names, rangeMappings, sources, sourcesContent };
	}

	traceRange({ start, end, generatedStart, name }: TracedRange, output: CollapsedMappings): void {
		const toGenerated = ({ column, line }: Position): Position => {
			const lineDelta = line - start.line;
			return {
				column: lineDelta === 0 ? generatedStart.column + column - start.column : column,
				line: generatedStart.line + lineDelta
			};
		};

		const coveredMappings = this.getMappingsStartingIn(start, end);
		const firstStart = coveredMappings[0]?.start;
		if (!firstStart || !isSamePosition(firstStart, start)) {
			const coveringStart = this.getMappingCovering(start.line, start.column);
			if (coveringStart) coveredMappings.unshift({ ...coveringStart, start });
			else output.endPreviousMapping(generatedStart.line, generatedStart.column);
		}

		for (let index = 0; index < coveredMappings.length; index++) {
			const { segment, segmentLine, start: mappingStart } = coveredMappings[index];
			const generated = toGenerated(mappingStart);
			// The outer range's name only applies where it starts.
			const inheritedName = isSamePosition(mappingStart, start) ? name : '';
			if (this.isRangeStart(segment)) {
				const mappingEnd = coveredMappings[index + 1]?.start ?? end;
				this.traceRangeMapping(
					segment,
					segmentLine,
					mappingStart,
					mappingEnd,
					generated,
					inheritedName,
					output
				);
			} else {
				this.tracePointMapping(segment, generated.line, generated.column, inheritedName, output);
			}
		}
	}

	traceSegment(line: number, column: number, name: string): SourceMapSegmentObject | null {
		if (this.rangeMappings) return this.traceSegmentInRanges(line, column, name);

		const segments = this.mappings[line];
		if (!segments) return null;

		// binary search through segments for the given column
		let searchStart = 0;
		const lastSegmentIndex = segments.length - 1;
		let searchEnd = lastSegmentIndex;

		while (searchStart <= searchEnd) {
			const m = (searchStart + searchEnd) >> 1;
			let segment = segments[m];

			// If a sourcemap does not have sufficient resolution to contain a
			// necessary mapping, e.g. because it only contains line information or
			// the column is not precise (e.g. the sourcemap is generated by esbuild, segment[0] may be shorter than the location of the first letter),
			// we approximate by finding the closest segment whose segment[0] is less than the given column
			if (segment[0] !== column && searchStart === searchEnd) {
				const approximatedSegmentIndex =
					segments[searchStart][0] > column ? Math.max(0, searchStart - 1) : searchStart;
				segment = segments[approximatedSegmentIndex];
			}
			if (segment[0] === column || searchStart === searchEnd) {
				if (segment.length == 1) return null;
				const source = this.sources[segment[1]];
				if (!source) return null;

				return source.traceSegment(
					segment[2],
					segment[3],
					segment.length === 5 ? this.names[segment[4]] : name
				);
			}
			if (segment[0] > column) {
				searchEnd = m - 1;
			} else {
				searchStart = m + 1;
			}
		}

		return null;
	}

	private traceSegmentInRanges(
		line: number,
		column: number,
		name: string
	): SourceMapSegmentObject | null {
		const segments = this.mappings[line];
		let segment = segments && findSegmentAtOrBefore(segments, column);
		let segmentLine = line;
		if (!segment) {
			segmentLine = this.getLineOfRangeCoveringStartOf(line);
			segment = segmentLine === -1 ? undefined : this.mappings[segmentLine].at(-1);
		}
		let isCoveredByRange = segment !== undefined && this.isRangeStart(segment);
		if (!segment) {
			// As in traceSegment, a column before the first segment of a line is
			// approximated with that segment's own position.
			segment = segments?.[0];
			isCoveredByRange = false;
		}
		if (!segment || segment.length === 1) return null;
		const source = this.sources[segment[1]];
		if (!source) return null;

		if (!isCoveredByRange) {
			return source.traceSegment(
				segment[2],
				segment[3],
				segment.length === 5 ? this.names[segment[4]] : name
			);
		}
		const lineDelta = line - segmentLine;
		const isAtRangeStart = lineDelta === 0 && column === segment[0];
		return source.traceSegment(
			segment[2] + lineDelta,
			lineDelta === 0 ? segment[3] + column - segment[0] : column,
			segment.length === 5 && isAtRangeStart ? this.names[segment[4]] : name
		);
	}

	private getMappingCovering(
		line: number,
		column: number
	): { segment: SourceMapSegment; segmentLine: number } | null {
		const segment = this.mappings[line] && findSegmentAtOrBefore(this.mappings[line], column);
		if (segment) return { segment, segmentLine: line };
		if (!this.rangeMappings) return null;
		const segmentLine = this.getLineOfRangeCoveringStartOf(line);
		return segmentLine === -1 ? null : { segment: this.mappings[segmentLine].at(-1)!, segmentLine };
	}

	private getLineOfRangeCoveringStartOf(line: number): number {
		if (!this.rangeLinesCoveringLineStarts) {
			const { mappings } = this;
			const rangeLines = new Int32Array(mappings.length + 1);
			let coveringLine = -1;
			for (let currentLine = 0; currentLine < mappings.length; currentLine++) {
				rangeLines[currentLine] = coveringLine;
				const segments = mappings[currentLine];
				if (segments.length > 0) {
					coveringLine = this.isRangeStart(segments.at(-1)!) ? currentLine : -1;
				}
			}
			rangeLines[mappings.length] = coveringLine;
			this.rangeLinesCoveringLineStarts = rangeLines;
		}
		return this.rangeLinesCoveringLineStarts[
			Math.min(line, this.rangeLinesCoveringLineStarts.length - 1)
		];
	}

	private getMappingsStartingIn(start: Position, end: Position) {
		const mappings: { segment: SourceMapSegment; segmentLine: number; start: Position }[] = [];
		for (let line = start.line; line <= end.line && line < this.mappings.length; line++) {
			const segments = this.mappings[line];
			let index = line === start.line ? findFirstSegmentAtOrAfter(segments, start.column) : 0;
			for (; index < segments.length; index++) {
				const segment = segments[index];
				const column = segment[0];
				if (line === end.line && column >= end.column) break;
				mappings.push({ segment, segmentLine: line, start: { column, line } });
			}
		}
		return mappings;
	}

	private isRangeStart(segment: SourceMapSegment): boolean {
		if (!this.rangeMappings) return false;
		if (!this.rangeStarts) {
			this.rangeStarts = new Set();
			for (const [line, indices] of this.rangeMappings.entries()) {
				const segments = this.mappings[line];
				if (!segments) break;
				for (const index of indices) {
					if (segments[index]) this.rangeStarts.add(segments[index]);
				}
			}
		}
		return this.rangeStarts.has(segment);
	}

	private tracePointMapping(
		segment: SourceMapSegment,
		generatedLine: number,
		generatedColumn: number,
		inheritedName: string,
		output: CollapsedMappings
	): void {
		const source = segment.length === 1 ? null : this.sources[segment[1]];
		if (!source) {
			output.endPreviousMapping(generatedLine, generatedColumn);
			return;
		}
		const name = segment.length === 5 ? this.names[segment[4]] : inheritedName;
		output.addSegment(
			generatedLine,
			generatedColumn,
			source.traceSegment(segment[2]!, segment[3]!, name),
			false
		);
	}

	private traceRangeMapping(
		segment: SourceMapSegment,
		segmentLine: number,
		start: Position,
		end: Position,
		generatedStart: Position,
		inheritedName: string,
		output: CollapsedMappings
	): void {
		const source = segment.length === 1 ? null : this.sources[segment[1]];
		if (!source) {
			output.endPreviousMapping(generatedStart.line, generatedStart.column);
			return;
		}
		const isAtRangeStart = start.line === segmentLine && start.column === segment[0];
		const name = segment.length === 5 && isAtRangeStart ? this.names[segment[4]] : inheritedName;
		const sourceStart = getPositionInRange(segment, segmentLine, start);
		if (isSamePosition(start, end)) {
			output.addSegment(
				generatedStart.line,
				generatedStart.column,
				source.traceSegment(sourceStart.line, sourceStart.column, name),
				false
			);
			return;
		}
		source.traceRange(
			{
				end: getPositionInRange(segment, segmentLine, end),
				generatedStart,
				name,
				start: sourceStart
			},
			output
		);
	}
}

function findFirstSegmentAtOrAfter(segments: readonly SourceMapSegment[], column: number): number {
	let low = 0;
	let high = segments.length;
	while (low < high) {
		const middle = (low + high) >> 1;
		if (segments[middle][0] < column) low = middle + 1;
		else high = middle;
	}
	return low;
}

function findSegmentAtOrBefore(
	segments: readonly SourceMapSegment[],
	column: number
): SourceMapSegment | undefined {
	const index = findFirstSegmentAtOrAfter(segments, column);
	return segments[index]?.[0] === column ? segments[index] : segments[index - 1];
}

// A range mapping ends where the next segment starts. The last one runs to the
// end of the code, which may have more lines than the mappings.
function getNextSegmentPosition(
	mappings: readonly (readonly SourceMapSegment[])[],
	line: number,
	index: number
): Position {
	if (index + 1 < mappings[line].length) return { column: mappings[line][index + 1][0], line };
	for (let nextLine = line + 1; nextLine < mappings.length; nextLine++) {
		if (mappings[nextLine].length > 0) return { column: mappings[nextLine][0][0], line: nextLine };
	}
	return { column: 0, line: Infinity };
}

// After a newline, both sides of a range restart at column 0.
function getPositionInRange(
	segment: SourceMapSegment,
	segmentLine: number,
	generated: Position
): Position {
	const lineDelta = generated.line - segmentLine;
	return {
		column: lineDelta === 0 ? segment[3]! + generated.column - segment[0] : generated.column,
		line: segment[2]! + lineDelta
	};
}

function isSamePosition(a: Position, b: Position): boolean {
	return a.line === b.line && a.column === b.column;
}

function getLinkMap(log: LogHandler) {
	return function linkMap(source: Source | Link, map: DecodedSourceMapOrMissing): Link {
		if (!map.missing) {
			return new Link(map, [source]);
		}

		log(LOGLEVEL_WARN, logSourcemapBroken(map.plugin));

		return new Link(
			{
				mappings: [],
				names: []
			},
			[source]
		);
	};
}

function getCollapsedSourcemap(
	id: string,
	originalCode: string,
	originalSourcemap: ExistingDecodedSourceMap | null,
	sourcemapChain: readonly DecodedSourceMapOrMissing[],
	linkMap: (source: Source | Link, map: DecodedSourceMapOrMissing) => Link
): Source | Link {
	let source: Source | Link;

	if (originalSourcemap) {
		const sources = originalSourcemap.sources;
		const sourcesContent = originalSourcemap.sourcesContent || [];
		const directory = dirname(id) || '.';
		const sourceRoot = originalSourcemap.sourceRoot || '.';

		// A source whose name is not known is null, and mappings to it are treated as unmapped
		const baseSources = sources.map((source, index) =>
			source == null
				? null
				: new Source(resolve(directory, sourceRoot, source), sourcesContent[index])
		);
		source = new Link(originalSourcemap, baseSources);
	} else {
		source = new Source(id, originalCode);
	}
	return sourcemapChain.reduce(linkMap, source);
}

export function collapseSourcemaps(
	file: string,
	map: Omit<DecodedSourceMap, 'sourcesContent'> & { sourcesContent: (string | null)[] },
	modules: readonly Module[],
	bundleSourcemapChain: readonly DecodedSourceMapOrMissing[],
	excludeContent: boolean | undefined,
	withRangeMappings: boolean,
	log: LogHandler
): SourceMap {
	const linkMap = getLinkMap(log);
	const moduleSources = modules
		.filter(module => !module.excludeFromSourcemap)
		.map(module =>
			getCollapsedSourcemap(
				module.id,
				module.originalCode,
				module.originalSourcemap,
				module.sourcemapChain,
				linkMap
			)
		);

	const link = new Link(map, moduleSources);
	const source = bundleSourcemapChain.reduce(linkMap, link);
	let { sources, sourcesContent, names, mappings, rangeMappings } =
		source.traceMappings(withRangeMappings);

	if (file) {
		const directory = dirname(file);
		sources = sources.map((source: string) => relative(directory, source));
		file = basename(file);
	}

	for (const module of modules) {
		resetSourcemapCache(module.originalSourcemap, module.sourcemapChain);
	}

	return new SourceMap({
		file,
		mappings,
		names,
		rangeMappings,
		sources,
		sourcesContent: excludeContent ? undefined : sourcesContent
	});
}

export function collapseSourcemap(
	id: string,
	originalCode: string,
	originalSourcemap: ExistingDecodedSourceMap | null,
	sourcemapChain: readonly DecodedSourceMapOrMissing[],
	log: LogHandler
): (ExistingDecodedSourceMap & { sources: string[] }) | null {
	if (
		sourcemapChain.length === 0 &&
		(!originalSourcemap || hasOnlyNamedSources(originalSourcemap))
	) {
		return originalSourcemap;
	}

	const source = getCollapsedSourcemap(
		id,
		originalCode,
		originalSourcemap,
		sourcemapChain,
		getLinkMap(log)
	) as Link;
	const map = source.traceMappings(source.rangeMappings !== undefined);
	return decodedSourcemap({ version: 3, ...map });
}

function hasOnlyNamedSources(
	map: ExistingDecodedSourceMap
): map is ExistingDecodedSourceMap & { sources: string[] } {
	return map.sources.every(source => source != null);
}
