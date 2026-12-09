import { describe, it } from 'mocha';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ScopeDescription } from '../../src/utils/scopeDescriptions.ts';
import {
	decodeOriginalScopes,
	encodeScopes,
	type GeneratedRange,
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

// Two vectors encode goldens differently from what we emit: `sibling-ranges`
// carries a surplus VLQ in its third top level range and `sibling-ranges-2`
// spreads the same ranges over three segment strings. Surplus VLQs are reserved
// for extensions and must not be emitted by generators, and we always emit a
// single `ranges` segment, so these are the canonical encodings.
const expectedEncodings: Record<string, { ranges?: string[]; scopes?: (string | null)[] }> = {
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
): { names: string[]; ranges: GeneratedRange[]; scopes: (ScopeDescription[] | null)[] } => {
	const definitionScopes: ScopeDescription[][] = [];
	const convertScope = (
		scope: GoldenOriginalScope,
		flattened: ScopeDescription[]
	): ScopeDescription => {
		const converted: ScopeDescription = {
			children: [],
			end: scope.end,
			isStackFrame: scope.isStackFrame,
			kind: scope.kind,
			name: scope.name,
			start: scope.start,
			variables: scope.variables.map(name => ({ name, variable: null }))
		};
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
		const flattened: ScopeDescription[] = [];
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

	for (const fixtureName of fixtureNames) {
		it(`decodes the ${fixtureName} conformance fixture`, () => {
			const expected = readFixtureJson<ExpectedSourceMap>(`${fixtureName}.map`);
			const golden = readFixtureJson<GoldenSourceMap>(`${fixtureName}.map.golden`);
			const names = expected.names ?? [];
			const model = convertSourceMap(golden, names);
			const decodedScopes = (expected.scopes ?? []).map(scopes =>
				scopes === null ? null : decodeOriginalScopes(scopes, names)
			);
			assert.deepEqual(decodedScopes, model.scopes);
		});
	}

	it('ignores items that are not part of the proposal', () => {
		assert.deepEqual(decodeOriginalScopes('BAAA,XAB,CAE', []), [
			{
				children: [],
				end: { column: 4, line: 0 },
				isStackFrame: false,
				kind: null,
				name: null,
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
								kind: null,
								name: null,
								start: { column: 1, line: 0 },
								variables: []
							}
						]
					]
				}),
			/Cannot encode out-of-order positions: 1:0 is before 1:1/u
		);
	});

	it('rejects describing the same scope in two places', () => {
		const repeatedScope: ScopeDescription = {
			children: [],
			end: { column: 5, line: 0 },
			isStackFrame: false,
			kind: null,
			name: null,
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
								kind: null,
								name: null,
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
		const declaringScope: ScopeDescription = {
			children: [],
			end: { column: 5, line: 0 },
			isStackFrame: false,
			kind: null,
			name: null,
			start: { column: 0, line: 0 },
			variables: [{ name: 'declared', variable: null }]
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

	it('rejects a name index that does not refer to a name', () => {
		assert.throws(decode('BHAAC'), /the name index 1 does not refer to a name/u);
		assert.throws(
			() => decodeOriginalScopes('BBAAA,CAA', [null] as unknown as string[]),
			/the name index 0 does not refer to a name/u
		);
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

	it('rejects a value with an invalid base64 character', () => {
		assert.throws(decode('B!'), /Cannot decode the value "!" from a base64 VLQ/u);
	});

	it('rejects a scope start that is flagged as having a name without giving its index', () => {
		assert.throws(decode('BBAA'), /an index is missing/u);
	});

	it('rejects a scope start whose position has only one value', () => {
		assert.throws(decode('BAA'), /a position is incomplete/u);
	});

	it('rejects a scope start without flags', () => {
		assert.throws(decode('B'), /a scope start without flags/u);
	});

	it('rejects a scope end without a scope start', () => {
		assert.throws(decode('C'), /a scope end without a scope start/u);
	});

	it('rejects variables without an open scope', () => {
		assert.throws(decode('D'), /variables without a scope/u);
	});
});
