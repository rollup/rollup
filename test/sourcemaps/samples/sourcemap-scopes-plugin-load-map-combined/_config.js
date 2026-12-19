const assert = require('node:assert/strict');
const { decodeScopes } = require('../../../helpers/decodedScopes.js');

const loadedCode = 'export const value = 42;\n';

// A module scope covering the whole original file.
const loadMap = {
	version: 3,
	file: 'transformed.js',
	mappings: 'AAAA',
	names: ['module'],
	scopes: ['BGAAA,CBA'],
	sources: ['original.js'],
	sourcesContent: [loadedCode]
};

let combinedMap = null;

module.exports = defineTest({
	description: 'returns the scopes of a load map in the combined sourcemap without ranges',
	formats: ['es'],
	options: {
		plugins: [
			{
				name: 'load-with-scopes',
				load(id) {
					return id.endsWith('transformed.js') ? { code: loadedCode, map: loadMap } : null;
				}
			},
			{
				// The first transform, so that the module has no other map than the load map
				// when the combined map is requested.
				name: 'combined-sourcemap',
				transform(code, id) {
					if (!id.endsWith('transformed.js')) {
						return null;
					}
					combinedMap = this.getCombinedSourcemap();
					return null;
				}
			}
		]
	},
	test() {
		const serializedCombinedMap = JSON.parse(combinedMap.toString());
		const { generatedRanges, originalScopes } = decodeScopes(serializedCombinedMap);
		assert.deepEqual(combinedMap.scopes, ['BGAAA,CBA']);
		assert.strictEqual(
			serializedCombinedMap.ranges,
			undefined,
			'plugin maps only contribute their scopes, the ranges are derived for the bundle'
		);
		assert.equal(generatedRanges.length, 0);
		assert.equal(serializedCombinedMap.names[originalScopes[0][0].kind], 'module');
		assert.equal(originalScopes[0][0].isStackFrame, true);
	}
});
