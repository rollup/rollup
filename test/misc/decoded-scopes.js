const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { decodeScopes, findScopeProblems } = require('../helpers/decodedScopes.js');

const readFixture = name =>
	JSON.parse(readFileSync(path.resolve(__dirname, '../sourcemap-scopes/fixtures', name), 'utf-8'));

// The encodings below are written by hand: "B"/"C" delimit original scopes, "E"/"F" generated
// ranges and "D"/"G" their variables and bindings, followed by base64 VLQ values.
const scopeDeclaringFoo = 'BCAAA,DC,CAF';
const rangeBindingFoo = 'ECAAA,GC,FF';

const mapWithBinding = {
	mappings: 'AAAA',
	names: ['global', 'foo'],
	ranges: [rangeBindingFoo],
	scopes: [scopeDeclaringFoo],
	sources: ['foo.js']
};

// Two sources that both declare a variable and a range that binds it to "foo", where the
// mapped positions of the second source cover the second line.
const mapWithTwoRanges = {
	mappings: 'AAAA;ACAA',
	names: ['global', 'foo'],
	ranges: ['ECAAA,GC,FF,EDBACA,GC,FAF'],
	scopes: ['BCAAA,DC,CAF', 'BCAAA,DC,CAF'],
	sources: ['foo.js', 'bar.js']
};

describe('decoded sourcemap scopes', () => {
	it('throws on a value with an invalid base64 character', () => {
		assert.throws(
			() => decodeScopes({ names: [], ranges: ['E!AA'] }),
			new Error('Cannot decode the value "!" from the base64 VLQ "!AA".')
		);
	});

	it('throws on a truncated base64 VLQ', () => {
		assert.throws(
			() => decodeScopes({ names: [], ranges: ['EAg'] }),
			new Error('Cannot decode the incomplete base64 VLQ "Ag".')
		);
	});

	it('throws on a generated range end without a range start', () => {
		assert.throws(
			() => decodeScopes({ names: [], ranges: ['FA'] }),
			new Error('Cannot decode the generated range item "FA" without a range start.')
		);
	});

	it('throws on an original scope end without a scope start', () => {
		assert.throws(
			() => decodeScopes({ names: [], scopes: ['CA'] }),
			new Error('Cannot decode the original scope item "CA" without a scope start.')
		);
	});

	it('throws on an original scope that is not closed', () => {
		assert.throws(
			() => decodeScopes({ names: [], scopes: ['BCAAA'] }),
			new Error('Cannot decode the original scopes: a scope is not closed in "BCAAA".')
		);
	});

	it('throws on original scope variables without a scope start', () => {
		assert.throws(
			() => decodeScopes({ names: [], scopes: ['DO'] }),
			new Error('Cannot decode the original scope item "DO" without a scope start.')
		);
	});

	it('throws on a generated range that is not closed', () => {
		assert.throws(
			() => decodeScopes({ names: [], ranges: ['ECAAA'] }),
			new Error('Cannot decode the generated ranges: a range is not closed in "ECAAA".')
		);
	});

	it('reports scopes it cannot decode', () => {
		assert.deepEqual(findScopeProblems({ mappings: '', names: [], ranges: ['E!AA'] }), [
			'the scopes of the sourcemap cannot be decoded: Cannot decode the value "!" from the base64 VLQ "!AA".'
		]);
	});

	it('decodes every string of the ranges array with its own position state', () => {
		const { names, ranges } = readFixture('sibling-ranges-2.map');
		const golden = readFixture('sibling-ranges-2.map.golden');
		assert.deepEqual(
			decodeScopes({ names, ranges }).generatedRanges.map(({ end, start }) => ({ end, start })),
			golden.ranges.map(({ end, start }) => ({ end, start }))
		);
	});

	it('accepts a binding that occurs in the code', () => {
		assert.deepEqual(findScopeProblems(mapWithBinding, 'foo();    '), []);
	});

	it('reports a binding that does not occur in the code', () => {
		assert.deepEqual(findScopeProblems(mapWithBinding, 'compute();'), [
			'generated range at 1:0 binds "foo" which does not occur in the code'
		]);
	});

	it('reports a binding that only occurs as part of another identifier', () => {
		assert.deepEqual(findScopeProblems(mapWithBinding, 'foobar();'), [
			'generated range at 1:0 binds "foo" which does not occur in the code'
		]);
	});

	it('accepts a range that ends after the last segment of a shorter line', () => {
		assert.deepEqual(
			findScopeProblems({ ...mapWithBinding, mappings: 'UAAA', ranges: ['ECAAA,GC,FL'] }, 'foo();'),
			[]
		);
	});

	it('reports a range that ends beyond its generated line', () => {
		assert.deepEqual(findScopeProblems({ ...mapWithBinding, ranges: ['ECAAA,GC,FK'] }, 'foo();'), [
			'generated range at 1:0 ends at 1:10 beyond the end of its generated line, which has 6 characters'
		]);
	});

	it('reports a range that ends beyond the last line of the code', () => {
		assert.deepEqual(
			findScopeProblems(
				{
					mappings: 'AAAA',
					names: ['global'],
					ranges: ['ECAAA,FBF'],
					scopes: ['BCAAA,CAF'],
					sources: ['foo.js']
				},
				'foo();'
			),
			['generated range at 1:0 ends at 2:5 beyond the last line of the code']
		);
	});

	it('reports ranges that are spread over several strings', () => {
		assert.deepEqual(
			findScopeProblems(
				{ ...mapWithTwoRanges, ranges: ['ECAAA,GC,FF', 'EDBACA,GC,FAF'] },
				'foo();\nbar();'
			),
			['Rollup encodes all generated ranges in one string but found 2']
		);
	});

	it('reports original scope indexes outside the names array', () => {
		assert.deepEqual(
			findScopeProblems(
				{
					mappings: '',
					names: ['global'],
					ranges: [],
					scopes: ['BDAAKG,DO,CAA'],
					sources: ['foo.js']
				},
				null
			),
			[
				'original scope of foo.js at 1:0 has the name index 5 outside the names array',
				'original scope of foo.js at 1:0 has the kind index 3 outside the names array',
				'original scope of foo.js at 1:0 has the variable index 7 outside the names array'
			]
		);
	});
});
