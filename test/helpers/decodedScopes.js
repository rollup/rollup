const { decode } = require('@jridgewell/sourcemap-codec');
const assert = require('node:assert');
const { existsSync, readFileSync, readdirSync } = require('node:fs');
const path = require('node:path');

const BASE64_DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

const decodeValues = text => {
	const values = [];
	let position = 0;
	while (position < text.length) {
		let result = 0;
		let shift = 0;
		let digit;
		do {
			if (position === text.length) {
				throw new Error(`Cannot decode the incomplete base64 VLQ "${text}".`);
			}
			const character = text[position++];
			digit = BASE64_DIGITS.indexOf(character);
			if (digit === -1) {
				throw new Error(`Cannot decode the value "${character}" from the base64 VLQ "${text}".`);
			}
			result += (digit & 31) * 2 ** shift;
			shift += 5;
		} while (digit & 32);
		values.push(result);
	}
	return values;
};

const toSigned = value => (value % 2 === 1 ? -(value - 1) / 2 : value / 2);

const advancePosition = (state, values, hasLine) => {
	const lineIncrement = hasLine ? values.shift() : 0;
	state.line += lineIncrement;
	const columnIncrement = values.shift();
	state.column = lineIncrement === 0 ? state.column + columnIncrement : columnIncrement;
	return { column: state.column, line: state.line };
};

const getOpenScope = (openScopes, item) => {
	const scope = openScopes[openScopes.length - 1];
	if (!scope) {
		throw new Error(`Cannot decode the original scope item "${item}" without a scope start.`);
	}
	return scope;
};

const decodeOriginalScopes = scopesString => {
	if (scopesString === null) {
		return null;
	}
	const positionState = { column: 0, line: 0 };
	const indexes = { kind: 0, name: 0, variables: 0 };
	const rootScopes = [];
	const openScopes = [];
	for (const item of scopesString.split(',')) {
		const tag = item[0];
		const values = decodeValues(item.slice(1));
		if (tag === 'B') {
			const flags = values.shift();
			const scope = {
				children: [],
				end: null,
				isStackFrame: Boolean(flags & 4),
				kind: null,
				name: null,
				start: advancePosition(positionState, values, true),
				variables: []
			};
			if (flags & 1) {
				indexes.name += toSigned(values.shift());
				scope.name = indexes.name;
			}
			if (flags & 2) {
				indexes.kind += toSigned(values.shift());
				scope.kind = indexes.kind;
			}
			const parent = openScopes[openScopes.length - 1];
			if (parent) {
				parent.children.push(scope);
			} else {
				rootScopes.push(scope);
			}
			openScopes.push(scope);
		} else if (tag === 'C') {
			const scope = getOpenScope(openScopes, item);
			openScopes.pop();
			scope.end = advancePosition(positionState, values, true);
		} else if (tag === 'D') {
			const variables = [];
			for (const value of values) {
				indexes.variables += toSigned(value);
				variables.push(indexes.variables);
			}
			getOpenScope(openScopes, item).variables = variables;
		} else {
			throw new Error(`Unknown original scope item "${tag}".`);
		}
	}
	if (openScopes.length > 0) {
		throw new Error(
			`Cannot decode the original scopes: a scope is not closed in "${scopesString}".`
		);
	}
	return rootScopes;
};

const getOpenRange = (openRanges, item) => {
	const range = openRanges[openRanges.length - 1];
	if (!range) {
		throw new Error(`Cannot decode the generated range item "${item}" without a range start.`);
	}
	return range;
};

const decodeGeneratedRanges = rangesStrings => {
	const rootRanges = [];
	// Every string of the ranges array is decoded on its own: the position state restarts at
	// its beginning, as pinned by the sibling-ranges-2 conformance fixture.
	for (const rangesString of rangesStrings) {
		const positionState = { column: 0, line: 0 };
		const definition = { scope: 0, source: 0 };
		const openRanges = [];
		for (const item of rangesString.split(',')) {
			const tag = item[0];
			const values = decodeValues(item.slice(1));
			if (tag === 'E') {
				const flags = values.shift();
				const range = {
					bindings: null,
					children: [],
					definition: null,
					end: null,
					stackFrameType: flags & 8 ? 'hidden' : flags & 4 ? 'original' : 'none',
					start: advancePosition(positionState, values, Boolean(flags & 1))
				};
				if (flags & 2) {
					const sourceIncrement = toSigned(values.shift());
					definition.source += sourceIncrement;
					const scopeValue = values.shift();
					definition.scope =
						sourceIncrement === 0 ? definition.scope + toSigned(scopeValue) : scopeValue;
					range.definition = { scope: definition.scope, source: definition.source };
				}
				const parent = openRanges[openRanges.length - 1];
				if (parent) {
					parent.children.push(range);
				} else {
					rootRanges.push(range);
				}
				openRanges.push(range);
			} else if (tag === 'F') {
				const range = getOpenRange(openRanges, item);
				openRanges.pop();
				range.end = advancePosition(positionState, values, values.length === 2);
			} else if (tag === 'G') {
				getOpenRange(openRanges, item).bindings = values;
			} else {
				throw new Error(`Unknown generated range item "${tag}".`);
			}
		}
		if (openRanges.length > 0) {
			throw new Error(
				`Cannot decode the generated ranges: a range is not closed in "${rangesString}".`
			);
		}
	}
	return rootRanges;
};

/**
 * @param {{ names: string[], ranges?: string[], scopes?: (string | null)[] }} sourcemap
 */
const decodeScopes = ({ names, ranges, scopes }) => {
	if (!scopes && !ranges) {
		return null;
	}
	return {
		generatedRanges: decodeGeneratedRanges(ranges ?? []),
		names,
		originalScopes: (scopes ?? []).map(decodeOriginalScopes)
	};
};

const isInside = (position, { end, start }) =>
	(start.line < position.line ||
		(start.line === position.line && start.column <= position.column)) &&
	(end.line > position.line || (end.line === position.line && end.column > position.column));

const getContainingChain = (roots, position) => {
	const chain = [];
	let candidates = roots;
	while (true) {
		const next = candidates.find(candidate => isInside(position, candidate));
		if (!next) {
			return chain;
		}
		chain.push(next);
		candidates = next.children;
	}
};

const flattenScopes = rootScopes => {
	const flattened = [];
	const addScope = scope => {
		flattened.push(scope);
		for (const child of scope.children) {
			addScope(child);
		}
	};
	for (const rootScope of rootScopes ?? []) {
		addScope(rootScope);
	}
	return flattened;
};

const formatPosition = ({ column, line }) => `${line + 1}:${column}`;

const isBeforeOrEqual = (position, other) =>
	position.line < other.line || (position.line === other.line && position.column <= other.column);

const isNameIndex = (index, names) =>
	Number.isSafeInteger(index) && index >= 0 && index < names.length;

const matchesIdentifier = (code, name) =>
	new RegExp(`(?<![\\w$])${name.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')}(?![\\w$])`, 'u').test(
		code
	);

const startsWithChain = (chain, prefix) =>
	prefix.length <= chain.length && prefix.every((node, index) => chain[index] === node);

const getNearestMappedPositions = (mappings, mappedLines, line) => {
	let index = 0;
	while (mappedLines[index] < line) {
		index++;
	}
	return [mappedLines[index - 1], mappedLines[index]].map(mappedLine => {
		if (mappedLine === undefined) {
			return null;
		}
		const segments = mappings[mappedLine];
		const column = mappedLine < line ? segments[segments.length - 1][0] : segments[0][0];
		return { column, line: mappedLine };
	});
};

const checkStructure = (nodes, label, problems, parent = null) => {
	for (const [index, node] of (nodes ?? []).entries()) {
		const description = `${label} at ${formatPosition(node.start)}`;
		if (!isBeforeOrEqual(node.start, node.end)) {
			problems.push(`${description} ends before it starts`);
		}
		if (
			parent &&
			!(isBeforeOrEqual(parent.start, node.start) && isBeforeOrEqual(node.end, parent.end))
		) {
			problems.push(`${description} is not contained in its parent`);
		}
		const previous = nodes[index - 1];
		if (previous) {
			if (!isBeforeOrEqual(previous.start, node.start)) {
				problems.push(`${description} is not sorted after ${formatPosition(previous.start)}`);
			} else if (!isBeforeOrEqual(previous.end, node.start)) {
				problems.push(`${description} overlaps the sibling at ${formatPosition(previous.start)}`);
			}
		}
		checkStructure(node.children, label, problems, node);
	}
};

const getBindings = (sourcemap, range) =>
	(range.bindings ?? []).map(index => sourcemap.names[index - 1] ?? null);

const findScopeProblems = (sourcemap, code) => {
	let decoded;
	try {
		decoded = decodeScopes(sourcemap);
	} catch (error) {
		return [`the scopes of the sourcemap cannot be decoded: ${error.message}`];
	}
	if (!decoded) {
		return [];
	}
	const problems = [];
	const names = sourcemap.names ?? [];
	const flattenedScopes = decoded.originalScopes.map(flattenScopes);
	const mappings = decode(sourcemap.mappings);
	const mappedLines = [];
	for (const [line, segments] of mappings.entries()) {
		if (segments.length > 0) {
			mappedLines.push(line);
		}
	}
	const rangesCount = sourcemap.ranges?.length ?? 0;
	if (rangesCount > 1) {
		problems.push(`Rollup encodes all generated ranges in one string but found ${rangesCount}`);
	}
	for (const [sourceIndex, rootScopes] of decoded.originalScopes.entries()) {
		const label = `original scope of ${sourcemap.sources[sourceIndex]}`;
		checkStructure(rootScopes, label, problems);
		for (const scope of flattenedScopes[sourceIndex]) {
			const description = `${label} at ${formatPosition(scope.start)}`;
			for (const [indexKind, index] of [
				['name', scope.name],
				['kind', scope.kind],
				...scope.variables.map(variableIndex => ['variable', variableIndex])
			]) {
				if (index !== null && !isNameIndex(index, names)) {
					problems.push(
						`${description} has the ${indexKind} index ${index} outside the names array`
					);
				}
			}
		}
	}
	checkStructure(decoded.generatedRanges, 'generated range', problems);
	const codeLines = code ? code.split('\n') : null;
	const lastMappedLine = mappedLines[mappedLines.length - 1];
	const lastMappedColumn =
		lastMappedLine === undefined
			? 0
			: Math.max(...mappings[lastMappedLine].map(([column]) => column));
	for (const range of flattenScopes(decoded.generatedRanges)) {
		const description = `generated range at ${formatPosition(range.start)}`;
		if (codeLines) {
			const lineLength = codeLines[range.end.line]?.length;
			if (lineLength === undefined) {
				problems.push(
					`${description} ends at ${formatPosition(range.end)} beyond the last line of the code`
				);
			} else {
				// The last ranges are closed at the end of the last mapped line or after its last
				// segment when that segment points beyond the end of the line.
				const allowedEnd =
					range.end.line === lastMappedLine
						? Math.max(lineLength, lastMappedColumn + 1)
						: lineLength;
				if (range.end.column > allowedEnd) {
					problems.push(
						`${description} ends at ${formatPosition(range.end)} beyond the end of its generated line, which has ${lineLength} characters`
					);
				}
			}
		}
		const definitionSource = range.definition && flattenedScopes[range.definition.source];
		const definition = definitionSource?.[range.definition.scope];
		const stackFrameType = range.stackFrameType ?? 'none';
		if (!definition) {
			if (range.definition) {
				problems.push(`${description} references a scope that does not exist`);
			} else if (stackFrameType !== 'none') {
				problems.push(`${description} is a "${stackFrameType}" stack frame without a definition`);
			}
			continue;
		}
		if (stackFrameType === 'hidden') {
			problems.push(`${description} is hidden although Rollup never outlines code`);
		} else if ((stackFrameType === 'original') !== definition.isStackFrame) {
			problems.push(
				`${description} has stack frame type "${stackFrameType}" but its original scope ${definition.isStackFrame ? 'is' : 'is not'} a stack frame`
			);
		}
		for (const index of range.bindings ?? []) {
			if (index > names.length) {
				problems.push(`${description} has the binding index ${index} outside the names array`);
			}
		}
		const bindings = getBindings(sourcemap, range);
		if (bindings.length !== definition.variables.length) {
			problems.push(
				`${description} has ${bindings.length} bindings for ${definition.variables.length} variables`
			);
		}
		if (code) {
			for (const binding of bindings) {
				if (binding !== null && !matchesIdentifier(code, binding)) {
					problems.push(`${description} binds "${binding}" which does not occur in the code`);
				}
			}
		}
	}
	if (codeLines) {
		// Code without any segment has no original position, so a generated range may only cover
		// it when the mapped code around it belongs to the same scopes, which is the case for
		// lines a plugin inserted inside a function. Blank lines are allowed to stay covered so
		// that ranges are not fragmented.
		for (const [line, text] of codeLines.entries()) {
			if (text.trim() === '' || (mappings[line] ?? []).length > 0) {
				continue;
			}
			const chain = getContainingChain(decoded.generatedRanges, { column: 0, line });
			if (chain.length === 0) {
				continue;
			}
			const isInsideSameScopes = getNearestMappedPositions(mappings, mappedLines, line).every(
				position =>
					position !== null &&
					startsWithChain(getContainingChain(decoded.generatedRanges, position), chain)
			);
			if (!isInsideSameScopes) {
				problems.push(`${line + 1}:0 is unmapped but nested in a generated range`);
			}
		}
	}
	for (const [line, lineSegments] of mappings.entries()) {
		const segments = [...lineSegments].sort(
			([firstColumn], [secondColumn]) => firstColumn - secondColumn
		);
		let previousColumn = -1;
		for (const [generatedColumn, sourceIndex, originalLine, originalColumn] of segments) {
			// The first segment of a generated column wins, as in generateRanges.
			if (generatedColumn === previousColumn) {
				continue;
			}
			previousColumn = generatedColumn;
			if (sourceIndex === undefined || originalLine === undefined || originalColumn === undefined) {
				continue;
			}
			const generatedChain = getContainingChain(decoded.generatedRanges, {
				column: generatedColumn,
				line
			});
			const originalChain = getContainingChain(decoded.originalScopes[sourceIndex] ?? [], {
				column: originalColumn,
				line: originalLine
			});
			if (generatedChain.length !== originalChain.length) {
				problems.push(
					`${formatPosition({ column: generatedColumn, line })} in ${sourcemap.sources[sourceIndex]} has ${generatedChain.length} generated ranges but ${originalChain.length} original scopes`
				);
				continue;
			}
			for (const [index, range] of generatedChain.entries()) {
				const definitionSource = range.definition && flattenedScopes[range.definition.source];
				const definition = definitionSource?.[range.definition.scope];
				if (definition !== originalChain[index]) {
					problems.push(
						`${formatPosition({ column: generatedColumn, line })} in ${sourcemap.sources[sourceIndex]} is nested in a range that does not reference its original scope`
					);
					break;
				}
			}
		}
	}
	return problems;
};

/**
 * Validates the scopes of every sourcemap in a generated output directory against its
 * generated file.
 * @param {string} directory
 */
const assertSourcemapScopesInDirectoryAreValid = directory => {
	for (const entry of readdirSync(directory, { withFileTypes: true })) {
		const entryPath = path.join(directory, entry.name);
		if (entry.isDirectory()) {
			assertSourcemapScopesInDirectoryAreValid(entryPath);
			continue;
		}
		if (!entry.name.endsWith('.map')) {
			continue;
		}
		const sourcemap = JSON.parse(readFileSync(entryPath, 'utf8'));
		const generatedFilePath = findGeneratedFilePath(entryPath, sourcemap.file);
		if (!generatedFilePath) {
			if (sourcemap.ranges || sourcemap.scopes) {
				assert.fail(`Cannot find the generated file of ${entryPath} that the scopes describe`);
			}
			continue;
		}
		assert.deepEqual(
			findScopeProblems(sourcemap, readFileSync(generatedFilePath, 'utf8')),
			[],
			`Invalid scopes in ${entryPath}`
		);
	}
};

const findGeneratedFilePath = (mapPath, fileName) => {
	if (fileName) {
		const pathFromFile = path.resolve(path.dirname(mapPath), fileName);
		if (existsSync(pathFromFile)) {
			return pathFromFile;
		}
	}
	const pathWithoutExtension = mapPath.slice(0, -'.map'.length);
	return existsSync(pathWithoutExtension) ? pathWithoutExtension : null;
};

module.exports = {
	assertSourcemapScopesInDirectoryAreValid,
	decodeScopes,
	findScopeProblems,
	flattenScopes,
	getContainingChain
};
