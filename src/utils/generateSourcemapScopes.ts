import type { SourceMap } from 'magic-string';
import type Variable from '../ast/variables/Variable';
import type Module from '../Module';
import type { ExistingDecodedSourceMap, SourceMapSegment } from '../rollup/types';
import { getLineStarts, type ScopeDescription } from './scopeDescriptions';
import {
	type EncodedScopes,
	encodeScopes,
	type GeneratedRange,
	type OriginalScope,
	type Position,
	tryDecodeOriginalScopes
} from './sourcemapScopes';

export interface SourceScopes {
	bindings: ReadonlyMap<Variable, string | null> | null;
	roots: readonly ScopeDescription[];
}

const collectBindings = (
	scope: ScopeDescription,
	bindings: Map<Variable, string | null>,
	getPropertyAccess: (name: string) => string
): void => {
	for (const { variable } of scope.variables) {
		if (variable === null || bindings.has(variable)) {
			continue;
		}
		// This must not be deferred: rendering other chunks can still change the
		// rendered name of these variables.
		bindings.set(variable, variable.included ? variable.getName(getPropertyAccess) || null : null);
	}
	for (const child of scope.children) {
		collectBindings(child, bindings, getPropertyAccess);
	}
};

export const collectModuleScopes = (
	modules: readonly Module[],
	getPropertyAccess: (name: string) => string
): Map<Module, SourceScopes> => {
	const moduleScopes = new Map<Module, SourceScopes>();
	for (const module of modules) {
		const root = module.getScopeDescription();
		if (root) {
			const bindings = new Map<Variable, string | null>();
			collectBindings(root, bindings, getPropertyAccess);
			moduleScopes.set(module, { bindings, roots: [root] });
		}
	}
	return moduleScopes;
};

const convertOriginalScope = ({
	children,
	end,
	isStackFrame,
	kind,
	name,
	start,
	variables
}: OriginalScope): ScopeDescription => ({
	children: children.map(convertOriginalScope),
	end,
	isStackFrame,
	kind: kind ?? null,
	name: name ?? null,
	start,
	variables: variables.map(name => ({ name, variable: null }))
});

const describeAsOriginalScope = (
	scope: ScopeDescription,
	children: OriginalScope[] = []
): OriginalScope => {
	const description: OriginalScope = {
		children,
		end: scope.end,
		isStackFrame: scope.isStackFrame,
		start: scope.start,
		variables: scope.variables.map(({ name }) => name)
	};
	if (scope.kind !== null) {
		description.kind = scope.kind;
	}
	if (scope.name !== null) {
		description.name = scope.name;
	}
	return description;
};

// A scope that starts and ends at the same position covers no code, e.g. the module scope
// of an empty source, so it describes nothing.
const coversNoCode = ({ end, start }: ScopeDescription): boolean =>
	end.line === start.line && end.column === start.column;

const describeAsOriginalScopes = (scopes: readonly ScopeDescription[]): OriginalScope[] =>
	scopes
		.filter(scope => !coversNoCode(scope))
		.map(scope => describeAsOriginalScope(scope, describeAsOriginalScopes(scope.children)));

const pluginSourceScopes = new WeakMap<ExistingDecodedSourceMap, (SourceScopes | null)[]>();

export const getPluginSourceScopes = (
	map: ExistingDecodedSourceMap,
	sourceIndex: number
): SourceScopes | null => {
	let scopesBySource = pluginSourceScopes.get(map);
	if (!scopesBySource) {
		pluginSourceScopes.set(map, (scopesBySource = []));
	}
	if (!(sourceIndex in scopesBySource)) {
		const encoded = Array.isArray(map.scopes) ? map.scopes[sourceIndex] : null;
		const decoded = encoded == null ? null : tryDecodeOriginalScopes(encoded, map.names);
		scopesBySource[sourceIndex] =
			decoded && decoded.length > 0
				? { bindings: null, roots: decoded.map(convertOriginalScope) }
				: null;
	}
	return scopesBySource[sourceIndex];
};

const isBeforeOrEqual = (position: Position, line: number, column: number): boolean =>
	position.line < line || (position.line === line && position.column <= column);

const isAfter = (position: Position, line: number, column: number): boolean =>
	position.line > line || (position.line === line && position.column > column);

const isInside = (
	{ start, end }: { end: Position; start: Position },
	line: number,
	column: number
) => isBeforeOrEqual(start, line, column) && isAfter(end, line, column);

const findChildAt = (
	children: readonly ScopeDescription[],
	line: number,
	column: number
): ScopeDescription | null => {
	let lowestCandidate = -1;
	let lowerBound = 0;
	let upperBound = children.length - 1;
	while (lowerBound <= upperBound) {
		const middle = (lowerBound + upperBound) >> 1;
		if (isBeforeOrEqual(children[middle].start, line, column)) {
			lowestCandidate = middle;
			lowerBound = middle + 1;
		} else {
			upperBound = middle - 1;
		}
	}
	if (lowestCandidate === -1) {
		return null;
	}
	const child = children[lowestCandidate];
	return isInside(child, line, column) ? child : null;
};

class SourceScopeTree {
	readonly encodedRoots: OriginalScope[] = [];
	private readonly bindingsByScope = new Map<ScopeDescription, (string | null)[]>();
	private readonly chain: ScopeDescription[] = [];
	private readonly encodedScopes = new Map<ScopeDescription, OriginalScope>();

	constructor(
		private readonly roots: readonly ScopeDescription[],
		private readonly variableBindings: ReadonlyMap<Variable, string | null> | null
	) {}

	findScopeChain(line: number, column: number): readonly ScopeDescription[] {
		while (this.chain.length > 0 && !isInside(this.chain[this.chain.length - 1], line, column)) {
			this.chain.pop();
		}
		if (this.chain.length === 0) {
			const root = findChildAt(this.roots, line, column);
			if (!root) {
				return this.chain;
			}
			this.chain.push(root);
		}
		while (true) {
			const child = findChildAt(this.chain[this.chain.length - 1].children, line, column);
			if (!child) {
				return this.chain;
			}
			this.chain.push(child);
		}
	}

	getBindings(scope: ScopeDescription): (string | null)[] {
		let bindings = this.bindingsByScope.get(scope);
		if (!bindings) {
			bindings = scope.variables.map(({ variable }) =>
				variable === null ? null : (this.variableBindings?.get(variable) ?? null)
			);
			this.bindingsByScope.set(scope, bindings);
		}
		return bindings;
	}

	addReferences(referencedScopes: ReadonlySet<ScopeDescription>): void {
		const addScope = (scope: ScopeDescription, enclosing: OriginalScope | null): void => {
			// Scopes are only referenced together with all their ancestors, as a range
			// is created for every scope of a chain, so unreferenced scopes cannot
			// contain referenced ones.
			if (!referencedScopes.has(scope)) {
				return;
			}
			const description = this.encodeScope(scope);
			(enclosing ? enclosing.children : this.encodedRoots).push(description);
			for (const child of scope.children) {
				addScope(child, description);
			}
		};
		for (const root of this.roots) {
			addScope(root, null);
		}
	}

	getEncodedScope(scope: ScopeDescription): OriginalScope {
		const encoded = this.encodedScopes.get(scope);
		if (!encoded) {
			// Every scope of a generated range is referenced, and referencing encodes it.
			throw new Error('Cannot encode a generated range whose original scope was not encoded.');
		}
		return encoded;
	}

	private encodeScope(scope: ScopeDescription): OriginalScope {
		const encoded = describeAsOriginalScope(scope);
		this.encodedScopes.set(scope, encoded);
		return encoded;
	}
}

// Segments that do not map to an original position are dropped on every path that
// can reach generateRanges.
type MappedSegment = [number, number, number, number, number?];

interface GeneratedScope {
	children: GeneratedScope[];
	end: Position;
	scope: ScopeDescription;
	start: Position;
	tree: SourceScopeTree;
}

const isBlankLine = (code: string, lineStarts: readonly number[], line: number): boolean => {
	const lineEnd = lineStarts[line + 1] ?? code.length + 1;
	for (let index = lineStarts[line]; index < lineEnd - 1; index++) {
		const character = code[index];
		if (character !== ' ' && character !== '\t' && character !== '\r') {
			return false;
		}
	}
	return true;
};

const getLineLength = (code: string, lineStarts: readonly number[], line: number): number => {
	const lineEnd = lineStarts[line + 1] ?? code.length + 1;
	const lastCharacter = lineEnd - 2;
	return lastCharacter >= lineStarts[line] && code[lastCharacter] === '\r'
		? lastCharacter - lineStarts[line]
		: lineEnd - 1 - lineStarts[line];
};

// Plugin maps may list the segments of a line out of order, which would end ranges before they start.
const getSegmentsInGeneratedOrder = (
	segments: readonly SourceMapSegment[]
): readonly SourceMapSegment[] => {
	for (let index = 1; index < segments.length; index++) {
		if (segments[index][0] < segments[index - 1][0]) {
			return [...segments].sort((segment, otherSegment) => segment[0] - otherSegment[0]);
		}
	}
	return segments;
};

const generateRanges = (
	code: string,
	mappings: readonly SourceMapSegment[][],
	trees: readonly (SourceScopeTree | null)[]
): GeneratedScope[] => {
	const roots: GeneratedScope[] = [];
	const openRanges: GeneratedScope[] = [];
	// A gap starts at the first line without any segment after a mapped line. Ranges end where the
	// gap starts unless the first segment after the gap continues their scopes, so that lines a
	// plugin inserted inside a function stay covered, while the code of a virtual module does not.
	let gapStartLine: number | null = null;
	const closeRangesFrom = (depth: number, line: number, column: number): void => {
		if (openRanges.length > depth) {
			const end = { column, line };
			while (openRanges.length > depth) {
				openRanges.pop()!.end = end;
			}
		}
	};
	const lineStarts = getLineStarts(code);
	let lastLine = -1;
	let lastColumn = -1;
	for (const [line, segments] of mappings.entries()) {
		// A line without any segment has no original position of its own. Unmapped code inside a
		// mapped line cannot be detected, so in a single-line bundle it stays in the preceding
		// ranges.
		if (segments.length === 0) {
			if (gapStartLine === null && lastLine >= 0 && !isBlankLine(code, lineStarts, line)) {
				gapStartLine = line;
			}
			continue;
		}
		for (const segment of getSegmentsInGeneratedOrder(segments)) {
			const [generatedColumn, sourceIndex, originalLine, originalColumn] = segment as MappedSegment;
			// Only one segment can describe a generated position, so a repeated column is dropped.
			if (line === lastLine && generatedColumn <= lastColumn) {
				continue;
			}
			lastLine = line;
			lastColumn = generatedColumn;
			const gapLine = gapStartLine;
			gapStartLine = null;
			const rangesEndLine = gapLine ?? line;
			const rangesEndColumn = gapLine === null ? generatedColumn : 0;
			const tree = trees[sourceIndex];
			if (!tree) {
				closeRangesFrom(0, rangesEndLine, rangesEndColumn);
				continue;
			}
			const chain = tree.findScopeChain(originalLine, originalColumn);
			let depth = 0;
			while (
				depth < chain.length &&
				depth < openRanges.length &&
				openRanges[depth].scope === chain[depth]
			) {
				depth++;
			}
			// Ranges stay open across nested ranges so that a scope resumes after them, and
			// every scope in the chain gets a range so that each mapped position is nested in
			// exactly the scopes of its original position.
			closeRangesFrom(depth, rangesEndLine, rangesEndColumn);
			if (chain.length > depth) {
				const position = { column: generatedColumn, line };
				for (let index = depth; index < chain.length; index++) {
					const range: GeneratedScope = {
						children: [],
						end: position,
						scope: chain[index],
						start: position,
						tree
					};
					(openRanges[index - 1]?.children ?? roots).push(range);
					openRanges[index] = range;
				}
			}
		}
	}
	if (lastLine < 0) {
		return roots;
	}
	if (lastLine >= lineStarts.length) {
		throw new Error(
			`Cannot derive ranges for mappings beyond the end of the code at line ${lastLine + 1}.`
		);
	}
	closeRangesFrom(0, lastLine, Math.max(getLineLength(code, lineStarts, lastLine), lastColumn + 1));
	return roots;
};

const addReferencedScopes = (
	ranges: readonly GeneratedScope[],
	references: Map<SourceScopeTree, Set<ScopeDescription>>
): void => {
	for (const range of ranges) {
		let scopes = references.get(range.tree);
		if (!scopes) {
			references.set(range.tree, (scopes = new Set()));
		}
		scopes.add(range.scope);
		addReferencedScopes(range.children, references);
	}
};

const convertRanges = (ranges: readonly GeneratedScope[]): GeneratedRange[] =>
	ranges.map(range => ({
		bindings: range.tree.getBindings(range.scope),
		children: convertRanges(range.children),
		definition: range.tree.getEncodedScope(range.scope),
		end: range.end,
		stackFrameType: range.scope.isStackFrame ? 'original' : 'none',
		start: range.start
	}));

export const generateSourcemapScopes = (
	code: string,
	mappings: readonly SourceMapSegment[][],
	names: readonly string[],
	sourceScopes: readonly (SourceScopes | null)[]
): EncodedScopes => {
	const trees = sourceScopes.map(source =>
		source ? new SourceScopeTree(source.roots, source.bindings) : null
	);
	const ranges = generateRanges(code, mappings, trees);
	const references = new Map<SourceScopeTree, Set<ScopeDescription>>();
	addReferencedScopes(ranges, references);
	for (const [tree, scopes] of references) {
		tree.addReferences(scopes);
	}
	return encodeScopes({
		names,
		ranges: convertRanges(ranges),
		scopes: trees.map(tree => tree?.encodedRoots ?? null)
	});
};

export const encodeScopesWithoutRanges = (
	names: readonly string[],
	roots: readonly ScopeDescription[]
): EncodedScopes => encodeScopes({ names, ranges: [], scopes: [describeAsOriginalScopes(roots)] });

export const attachSourcemapScopes = (map: SourceMap, encoded: EncodedScopes): void => {
	const { names, ranges, scopes } = encoded;
	if (!scopes.some(scope => scope !== null)) {
		return;
	}
	map.names = names;
	Object.assign(map, ranges.length === 0 ? { scopes } : { ranges, scopes });
};
