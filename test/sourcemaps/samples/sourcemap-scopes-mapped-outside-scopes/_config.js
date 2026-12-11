const assert = require('node:assert/strict');
const { encode } = require('@jridgewell/sourcemap-codec');
const { decodeScopes, getContainingChain } = require('../../../helpers/decodedScopes.js');

const loadedCode = "console.log('before');\nconsole.log('inside');\nconsole.log('after');\n";

// A single scope that only covers the second line of the original file, so the mapped
// positions before and after it are outside every supplied root scope.
const loadMap = {
	version: 3,
	file: 'main.js',
	mappings: encode([[[0, 0, 0, 0]], [[0, 0, 1, 0]], [[0, 0, 2, 0]]]),
	names: ['module'],
	scopes: ['BCBAA,CBA'],
	sources: ['original.js'],
	sourcesContent: ['before\ninside\nafter\n']
};

module.exports = defineTest({
	description: 'leaves mapped positions outside every supplied root scope without ranges',
	formats: ['es'],
	options: {
		plugins: [
			{
				name: 'partial-scope-load-map',
				load(id) {
					return id.endsWith('main.js') ? { code: loadedCode, map: loadMap } : null;
				}
			}
		]
	},
	test(code, map) {
		const { generatedRanges, names, originalScopes } = decodeScopes(map);
		assert.ok(code.includes("console.log('inside')"));
		const [moduleScope] = originalScopes[0];
		assert.deepEqual(moduleScope.start, { column: 0, line: 1 });
		assert.equal(names[moduleScope.kind], 'module');

		assert.deepEqual(getContainingChain(generatedRanges, { column: 0, line: 0 }), []);
		assert.equal(getContainingChain(generatedRanges, { column: 0, line: 1 }).length, 1);
		assert.deepEqual(getContainingChain(generatedRanges, { column: 0, line: 2 }), []);
	}
});
