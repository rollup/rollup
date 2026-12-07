import { describe, it } from 'mocha';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
	decodeOriginalScopes,
	encodeScopes,
	type GeneratedRange,
	type OriginalScope,
	type Position
} from '../../src/utils/sourcemapScopes.ts';

interface GoldenSourceMap {
	ranges: GoldenGeneratedRange[];
	sources: GoldenSource[];
}

interface GoldenSource {
	rootScopes: GoldenOriginalScope[];
}

interface GoldenOriginalScope {
	children: GoldenOriginalScope[];
	end: Position;
	isStackFrame: boolean;
	kind: string | null;
	name: string | null;
	start: Position;
	variables: string[];
}

interface GoldenBindingRecord {
	binding: string | null;
	from: Position;
}

interface GoldenGeneratedRange {
	bindings: GoldenBindingRecord[][];
	callSite: Position & { sourceIndex: number };
	children: GoldenGeneratedRange[];
	definition: { scope: number; source: number } | null;
	end: Position;
	stackFrameType: 'hidden' | 'none' | 'original';
	start: Position;
}

interface ExpectedSourceMap {
	names?: string[];
	ranges?: string[];
	scopes?: (string | null)[];
}

const fixturesDirectory = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');

// Three vectors encode goldens differently from what we emit: `sibling-ranges`
// carries a surplus VLQ in its third top level range, `sibling-ranges-2` spreads
// the same ranges over three segment strings, and
// `multiple-root-original-scopes-in-one-file` carries a surplus name delta that
// decodes to a different name than its golden file states. Surplus VLQs are
// reserved for extensions and must not be emitted by generators, and we always
// emit a single `ranges` segment, so these are the canonical encodings.
const expectedEncodings: Record<string, { ranges?: string[]; scopes?: (string | null)[] }> = {
	'multiple-root-original-scopes-in-one-file': {
		scopes: ['BDAACA,CKA,BCBAA,CtSA,BCkDKA,CAe,BHAACA,CAA,BHAACA,DI,CAA']
	},
	'sibling-ranges': { ranges: ['ECAAA,FK,EDKACA,FK,EBKA,FK'] },
	'sibling-ranges-2': { ranges: ['ECAAA,FK,EDKACA,FK,EBKA,FK'] }
};

const readFixtureJson = <Fixture>(fileName: string): Fixture =>
	JSON.parse(readFileSync(path.join(fixturesDirectory, fileName), 'utf8')) as Fixture;

const convertBinding = (records: GoldenBindingRecord[]): string | null => {
	if (records.length === 0) {
		return null;
	}
	assert.equal(records.length, 1, 'the encoder does not support sub-range bindings');
	return records[0].binding;
};

const convertSourceMap = (
	golden: GoldenSourceMap,
	names: string[]
): { names: string[]; ranges: GeneratedRange[]; scopes: (OriginalScope[] | null)[] } => {
	const definitionScopes: OriginalScope[][] = [];
	const convertScope = (scope: GoldenOriginalScope, flattened: OriginalScope[]): OriginalScope => {
		const converted: OriginalScope = {
			children: [],
			end: scope.end,
			isStackFrame: scope.isStackFrame,
			start: scope.start,
			variables: scope.variables
		};
		if (scope.kind !== null) {
			converted.kind = scope.kind;
		}
		if (scope.name !== null) {
			converted.name = scope.name;
		}
		flattened.push(converted);
		for (const child of scope.children) {
			converted.children.push(convertScope(child, flattened));
		}
		return converted;
	};
	const scopes = golden.sources.map(source => {
		if (source.rootScopes.length === 0) {
			definitionScopes.push([]);
			return null;
		}
		const flattened: OriginalScope[] = [];
		const rootScopes = source.rootScopes.map(rootScope => convertScope(rootScope, flattened));
		definitionScopes.push(flattened);
		return rootScopes;
	});
	const convertRange = (range: GoldenGeneratedRange): GeneratedRange => {
		const converted: GeneratedRange = {
			children: range.children.map(convertRange),
			end: range.end,
			stackFrameType: range.stackFrameType,
			start: range.start
		};
		if (range.definition) {
			converted.definition = definitionScopes[range.definition.source][range.definition.scope];
		}
		assert.equal(range.callSite, null, 'the encoder does not support call sites');
		if (range.bindings.length > 0) {
			converted.bindings = range.bindings.map(convertBinding);
		}
		return converted;
	};
	return { names, ranges: golden.ranges.map(convertRange), scopes };
};

describe('sourcemap scopes encoding', () => {
	const fixtureNames = readdirSync(fixturesDirectory)
		.filter(fileName => fileName.endsWith('.map'))
		.map(fileName => fileName.slice(0, -'.map'.length))
		.sort();

	for (const fixtureName of fixtureNames) {
		it(`encodes the ${fixtureName} conformance fixture`, () => {
			const expected = readFixtureJson<ExpectedSourceMap>(`${fixtureName}.map`);
			const golden = readFixtureJson<GoldenSourceMap>(`${fixtureName}.map.golden`);
			const names = expected.names ?? [];
			const encoded = encodeScopes(convertSourceMap(golden, names));
			const encodings = expectedEncodings[fixtureName] ?? {};
			assert.deepEqual(encoded.names, names);
			assert.deepEqual(encoded.scopes, encodings.scopes ?? expected.scopes ?? []);
			assert.deepEqual(encoded.ranges, encodings.ranges ?? expected.ranges ?? []);
		});
	}
});

describe('sourcemap scopes decoding', () => {
	const fixtureNames = readdirSync(fixturesDirectory)
		.filter(fileName => fileName.endsWith('.map'))
		.map(fileName => fileName.slice(0, -'.map'.length))
		.sort();

	// The vendored scopes of this vector carry a surplus name delta that decodes to a
	// name their own golden file does not declare (see expectedEncodings), so only
	// the structure of the decoded scopes can be compared.
	const fixturesWithUnreliableScopeNames = new Set(['multiple-root-original-scopes-in-one-file']);

	const withoutScopeNames = (scopes: readonly (readonly OriginalScope[] | null)[]) =>
		JSON.parse(JSON.stringify(scopes, (key, value) => (key === 'name' ? undefined : value)));

	for (const fixtureName of fixtureNames) {
		it(`decodes the ${fixtureName} conformance fixture`, () => {
			const expected = readFixtureJson<ExpectedSourceMap>(`${fixtureName}.map`);
			const golden = readFixtureJson<GoldenSourceMap>(`${fixtureName}.map.golden`);
			const names = expected.names ?? [];
			const model = convertSourceMap(golden, names);
			const decodedScopes = (expected.scopes ?? []).map(scopes =>
				scopes === null ? null : decodeOriginalScopes(scopes, names)
			);
			const compare = fixturesWithUnreliableScopeNames.has(fixtureName)
				? withoutScopeNames
				: (scopes: readonly (readonly OriginalScope[] | null)[]) => scopes;
			assert.deepEqual(compare(decodedScopes), compare(model.scopes));
		});
	}

	it('ignores items that are not part of the proposal', () => {
		assert.deepEqual(decodeOriginalScopes('BAAA,XAB,CAE', []), [
			{
				children: [],
				end: { column: 4, line: 0 },
				isStackFrame: false,
				start: { column: 0, line: 0 },
				variables: []
			}
		]);
	});

	it('decodes an empty string to no scopes', () => {
		assert.deepEqual(decodeOriginalScopes('', []), []);
	});
});

describe('sourcemap scopes validation', () => {
	it('rejects a scope whose end is before its start', () => {
		assert.throws(
			() =>
				encodeScopes({
					names: [],
					ranges: [],
					scopes: [
						[
							{
								children: [],
								end: { column: 0, line: 0 },
								isStackFrame: false,
								start: { column: 1, line: 0 },
								variables: []
							}
						]
					]
				}),
			/Cannot encode the value/u
		);
	});

	it('rejects describing the same scope in two places', () => {
		const repeatedScope: OriginalScope = {
			children: [],
			end: { column: 5, line: 0 },
			isStackFrame: false,
			start: { column: 0, line: 0 },
			variables: []
		};
		assert.throws(
			() => encodeScopes({ names: [], ranges: [], scopes: [[repeatedScope, repeatedScope]] }),
			/contain the same scope more than once/u
		);
	});

	it('rejects a range whose definition is not part of any scope tree', () => {
		assert.throws(
			() =>
				encodeScopes({
					names: [],
					ranges: [
						{
							children: [],
							definition: {
								children: [],
								end: { column: 5, line: 0 },
								isStackFrame: false,
								start: { column: 0, line: 0 },
								variables: []
							},
							end: { column: 5, line: 0 },
							start: { column: 0, line: 0 }
						}
					],
					scopes: []
				}),
			/is not part of any source scope tree/u
		);
	});

	it('rejects bindings that do not cover the variables of the referenced scope', () => {
		const declaringScope: OriginalScope = {
			children: [],
			end: { column: 5, line: 0 },
			isStackFrame: false,
			start: { column: 0, line: 0 },
			variables: ['declared']
		};
		assert.throws(
			() =>
				encodeScopes({
					names: [],
					ranges: [
						{
							children: [],
							definition: declaringScope,
							end: { column: 5, line: 0 },
							start: { column: 0, line: 0 }
						}
					],
					scopes: [[declaringScope]]
				}),
			/0 bindings vs[.] 1 declared variables/u
		);
	});
});

describe('sourcemap scopes decoding rejections', () => {
	const decode = (encoded: string) => () => decodeOriginalScopes(encoded, []);

	it('rejects a decoded tree with an unclosed scope', () => {
		assert.throws(decode('BAAA'), /a scope is not closed/u);
	});

	it('rejects a name index that is out of range', () => {
		assert.throws(decode('BHAAC'), /the name index 1 is out of range/u);
	});

	it('rejects an incomplete VLQ value', () => {
		assert.throws(decode('BAAA,Dg'), /incomplete base64 VLQ/u);
	});

	it('rejects a VLQ value beyond the safe integer range', () => {
		assert.throws(decode(`BAAA,D${'h'.repeat(13)}A`), /beyond the safe integer range/u);
	});

	it('rejects a position beyond the safe integer range', () => {
		assert.throws(
			decode('BA//////////HA,BA//////////HA'),
			/a position is beyond the safe integer range/u
		);
	});
});
