const assert = require('node:assert/strict');
const { decode } = require('@jridgewell/sourcemap-codec');
const { decodeScopes, flattenScopes } = require('../../../helpers/decodedScopes.js');

module.exports = defineTest({
	description: 'drops the second segment of a generated column from the ranges',
	formats: ['es'],
	// The plugin maps the first generated column to a position in the function and to a
	// position outside of it. Only one segment can describe a generated position, so Rollup
	// drops the second one from the ranges while both remain in the mappings.
	options: {
		output: {
			plugins: [
				{
					name: 'duplicate-columns',
					renderChunk(code) {
						const lines = code.split('\n');
						const functionLine = lines.findIndex(line => line.startsWith('function double'));
						const bodyLine = lines.findIndex(line => line.includes('value * 2'));
						const logLine = lines.findIndex(line => line.startsWith('console.log'));
						const mappings = lines.map(() => []);
						mappings[0] = [
							[0, 0, bodyLine, 0],
							[0, 0, logLine, 0],
							[4, 0, functionLine, 4]
						];
						return { code, map: { mappings, names: [], sources: ['main.js'], version: 3 } };
					}
				}
			]
		}
	},
	test(code, map) {
		const { generatedRanges, names, originalScopes } = decodeScopes(map);
		const flattenedScopes = originalScopes.map(flattenScopes);
		const [moduleRange] = generatedRanges;
		assert.equal(names[flattenedScopes[0][moduleRange.definition.scope].kind], 'module');

		// The second segment at column 0 is dropped, so the function is described by one range
		// that continues to its end instead of being split at the same column.
		assert.equal(moduleRange.children.length, 1);
		const [functionRange] = moduleRange.children;
		assert.equal(names[flattenedScopes[0][functionRange.definition.scope].kind], 'function');
		assert.deepEqual(functionRange.start, { column: 0, line: 0 });
		assert.ok(functionRange.end.column > 4);

		// Both segments remain in the mappings, only the ranges omit the second one.
		assert.equal(decode(map.mappings)[0].length, 3);
		assert.equal(code.split('\n')[0], 'function double(value) {');
	}
});
