const assert = require('node:assert/strict');
const { encode } = require('@jridgewell/sourcemap-codec');
const { decodeScopes } = require('../../../helpers/decodedScopes.js');

const loadedCode = "console.log('value');\n";

// A scope without kind and name: its flags are zero, so the plugin names array stays empty.
const loadMap = {
	version: 3,
	file: 'main.js',
	mappings: encode([[[0, 0, 0, 0]]]),
	names: [],
	scopes: ['BAAA,CBA'],
	sources: ['original.js'],
	sourcesContent: [loadedCode]
};

module.exports = defineTest({
	description: 'keeps plugin scopes without kind and name',
	formats: ['es'],
	options: {
		plugins: [
			{
				name: 'anonymous-scope-load-map',
				load(id) {
					return id.endsWith('main.js') ? { code: loadedCode, map: loadMap } : null;
				}
			}
		]
	},
	test(code, map) {
		const { names, originalScopes } = decodeScopes(map);
		assert.ok(code.includes("console.log('value')"));
		assert.equal(map.scopes[0], 'BAAA,CBA');
		assert.deepEqual(names, []);
		const [scope] = originalScopes[0];
		assert.equal(scope.kind, null);
		assert.equal(scope.name, null);
		assert.deepEqual(scope.start, { column: 0, line: 0 });
		assert.deepEqual(scope.end, { column: 0, line: 1 });
	}
});
