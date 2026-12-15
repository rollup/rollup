const assert = require('node:assert/strict');
const path = require('node:path');
const { decode, decodeRangeMappings } = require('@jridgewell/sourcemap-codec');

/**
 * Asserts that every position of `code` resolves through `composedMap`, read
 * with its range mappings, like it does through `outerMap` (the last step
 * alone, pointing into the intermediate code) followed by the earlier step's
 * map of the intermediate file it lands in. The outer and inner maps have their
 * ranges exploded into points, so the two sides share no range logic.
 * `innerSteps` holds the code and map of those files by basename; files without
 * one were not changed by the earlier step. Positions that are unmapped on both
 * routes agree, so each inner step, or the outer map if there are none, must
 * also map some position for the check not to pass vacuously.
 */
exports.assertComposedPositions = function assertComposedPositions(
	code,
	composedMap,
	outerMap,
	innerSteps
) {
	const resolveComposed = createRangeResolver(composedMap);
	const resolveOuter = createPositionResolver(outerMap, code);
	const resolveInner = new Map(
		Object.entries(innerSteps).map(([fileName, step]) => [
			fileName,
			createPositionResolver(step.map, step.code)
		])
	);
	const mappedPositionsByStep = new Map(
		[...resolveInner.keys()].map(fileName => [fileName, 0]).concat([['', 0]])
	);

	for (const [line, text] of code.split('\n').entries()) {
		for (let column = 0; column <= text.length; column++) {
			const intermediate = resolveOuter(line, column);
			const resolveIntermediate =
				intermediate && resolveInner.get(path.basename(intermediate.source));
			const expected = resolveIntermediate
				? resolveIntermediate(intermediate.line, intermediate.column)
				: intermediate;
			assert.deepEqual(
				toComparablePosition(resolveComposed(line, column)),
				toComparablePosition(expected),
				`at ${line}:${column} ${JSON.stringify(text)}`
			);
			if (expected) {
				const step = resolveIntermediate ? path.basename(intermediate.source) : '';
				mappedPositionsByStep.set(step, mappedPositionsByStep.get(step) + 1);
			}
		}
	}

	const stepsThatMustMap = resolveInner.size > 0 ? [...resolveInner.keys()] : [''];
	for (const step of stepsThatMustMap) {
		assert.ok(
			mappedPositionsByStep.get(step) > 0,
			step
				? `no position is mapped through the inner step of ${step}`
				: 'no position is mapped by the outer map'
		);
	}
};

/**
 * Asserts where tokens on the first generated line starting with
 * `generatedLineStart`, ignoring indentation, resolve to: either
 * `<source basename>:<1-based line>:<0-based column>`, or `null` for unmapped.
 */
exports.assertOriginalPositions = function assertOriginalPositions(
	code,
	map,
	generatedLineStart,
	expectedPositionByToken
) {
	const lines = code.split('\n');
	const line = lines.findIndex(text => text.trimStart().startsWith(generatedLineStart));
	assert.notEqual(line, -1, `no generated line starts with ${JSON.stringify(generatedLineStart)}`);
	const resolve = createRangeResolver(map);
	for (const [token, expectedPosition] of Object.entries(expectedPositionByToken)) {
		const column = lines[line].indexOf(token);
		assert.notEqual(
			column,
			-1,
			`${JSON.stringify(token)} is not in ${JSON.stringify(lines[line])}`
		);
		const position = resolve(line, column);
		assert.equal(
			position && `${path.basename(position.source)}:${position.line + 1}:${position.column}`,
			expectedPosition,
			`${JSON.stringify(token)} in ${JSON.stringify(lines[line])}`
		);
	}
};

/**
 * Returns a lookup of 0-based generated positions in a sourcemap of `code`,
 * which uses no range logic: every range mapping is first replaced by one point
 * mapping per character it covers, up to the next segment, and a position then
 * resolves to the last segment at or before it on its line.
 */
function createPositionResolver(map, code) {
	const lineLengths = code.split('\n').map(text => text.length);
	const pointMappings = explodeRangeMappings(
		decodeMappings(map),
		typeof map.rangeMappings === 'string'
			? decodeRangeMappings(map.rangeMappings)
			: map.rangeMappings || [],
		lineLengths
	);

	return (line, column) => {
		const segments = pointMappings[line] || [];
		const index = findSegmentIndex(segments, column);
		const segment = segments[index];
		if (!segment || segment.length === 1) return null;
		return {
			column: segment[3],
			line: segment[2],
			name: segment.length === 5 ? map.names[segment[4]] : null,
			source: map.sources[segment[1]]
		};
	};
}

exports.createPositionResolver = createPositionResolver;

/**
 * Returns a lookup of 0-based generated positions that reads range mappings
 * like a consumer of the extension: a position resolves to the last segment at
 * or before it on its line, or to a range that started on an earlier line and
 * was not ended by a segment since. Inside a range, the original position is
 * offset from the range's start; after a newline, both sides restart at 0.
 */
function createRangeResolver(map) {
	const mappings = decodeMappings(map);
	const rangeMappings =
		typeof map.rangeMappings === 'string'
			? decodeRangeMappings(map.rangeMappings)
			: map.rangeMappings || [];
	const isRangeStart = (line, index) => rangeMappings[line]?.includes(index) ?? false;

	return (line, column) => {
		const segments = mappings[line] || [];
		let index = findSegmentIndex(segments, column);
		let segmentLine = line;
		if (index === -1) {
			segmentLine = Math.min(line, mappings.length) - 1;
			while (segmentLine >= 0 && mappings[segmentLine].length === 0) segmentLine--;
			if (segmentLine === -1) return null;
			index = mappings[segmentLine].length - 1;
			if (!isRangeStart(segmentLine, index)) return null;
		}
		const segment = mappings[segmentLine][index];
		if (segment.length === 1) return null;
		const isRange = isRangeStart(segmentLine, index);
		const lineDelta = line - segmentLine;
		const isAtSegment = lineDelta === 0 && column === segment[0];
		return {
			column: !isRange ? segment[3] : lineDelta === 0 ? segment[3] + column - segment[0] : column,
			line: segment[2] + (isRange ? lineDelta : 0),
			name: segment.length === 5 && (!isRange || isAtSegment) ? map.names[segment[4]] : null,
			source: map.sources[segment[1]]
		};
	};
}

function decodeMappings(map) {
	return typeof map.mappings === 'string' ? decode(map.mappings) : map.mappings;
}

/**
 * The index of the last segment at or before `column`, or -1. Of several
 * segments at exactly `column`, the first one is used.
 */
function findSegmentIndex(segments, column) {
	const firstAfter = findFirstSegmentIndex(segments, segment => segment[0] > column);
	if (segments[firstAfter - 1]?.[0] !== column) return firstAfter - 1;
	return findFirstSegmentIndex(segments, segment => segment[0] >= column);
}

function findFirstSegmentIndex(segments, isAtOrPastTarget) {
	let low = 0;
	let high = segments.length;
	while (low < high) {
		const middle = (low + high) >> 1;
		if (isAtOrPastTarget(segments[middle])) high = middle;
		else low = middle + 1;
	}
	return low;
}

function explodeRangeMappings(mappings, rangeMappings, lineLengths) {
	const segments = mappings.flatMap((lineSegments, line) =>
		lineSegments.map((segment, index) => ({
			isRange: rangeMappings[line]?.includes(index),
			line,
			segment
		}))
	);
	const pointMappings = lineLengths.map(() => []);

	for (const [index, { isRange, line, segment }] of segments.entries()) {
		if (!isRange || segment.length === 1) {
			pointMappings[line]?.push(segment);
			continue;
		}
		const next = segments[index + 1];
		const lastLine = next ? Math.min(next.line, lineLengths.length - 1) : lineLengths.length - 1;
		for (let coveredLine = line; coveredLine <= lastLine; coveredLine++) {
			const lineDelta = coveredLine - line;
			const to = next && coveredLine === next.line ? next.segment[0] : lineLengths[coveredLine] + 1;
			// The segment itself is kept even if the next one shares its column.
			if (lineDelta === 0) pointMappings[line].push(segment);
			for (let column = lineDelta === 0 ? segment[0] + 1 : 0; column < to; column++) {
				pointMappings[coveredLine].push([
					column,
					segment[1],
					segment[2] + lineDelta,
					lineDelta === 0 ? segment[3] + column - segment[0] : column
				]);
			}
		}
	}
	return pointMappings;
}

exports.countRangeMappings = function countRangeMappings(map) {
	return decodeRangeMappings(map.rangeMappings).flat().length;
};

/**
 * Names are left out: rollup keeps the outer name where the inner map has
 * none, which going through the maps one after the other cannot express.
 */
function toComparablePosition(position) {
	return (
		position && {
			column: position.column,
			line: position.line,
			source: path.basename(position.source)
		}
	);
}
