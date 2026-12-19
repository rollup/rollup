const assert = require('node:assert/strict');
const { encode } = require('@jridgewell/sourcemap-codec');
const { decodeScopes } = require('../../../helpers/decodedScopes.js');

const loadedCode = "console.log('first');\nconsole.log('second');\n";

// The sourceRoot of the bottom map prefixes both sources. Only the first source has a scope
// tree while the second one has an empty string instead of a tree.
const loadMap = {
	version: 3,
	file: 'main.js',
	mappings: encode([[[0, 0, 0, 0]], [[0, 1, 0, 0]]]),
	names: ['module'],
	scopes: ['BCAAA,CBA', ''],
	sourceRoot: 'src',
	sources: ['first.js', 'second.js'],
	sourcesContent: ['first\n', 'second\n']
};

module.exports = defineTest({
	description: 'resolves the sources of a bottom map with a sourceRoot and skips empty scopes',
	formats: ['es'],
	options: {
		plugins: [
			{
				name: 'empty-scopes-load-map',
				load(id) {
					return id.endsWith('main.js') ? { code: loadedCode, map: loadMap } : null;
				}
			}
		]
	},
	test(code, map) {
		const { names, originalScopes } = decodeScopes(map);
		assert.ok(code.includes("console.log('second')"));
		const firstIndex = map.sources.findIndex(source => source.endsWith('/src/first.js'));
		const secondIndex = map.sources.findIndex(source => source.endsWith('/src/second.js'));
		assert.ok(firstIndex >= 0, 'expected src/first.js in the sources');
		assert.ok(secondIndex >= 0, 'expected src/second.js in the sources');
		assert.equal(originalScopes.length, map.sources.length);

		const [moduleScope] = originalScopes[firstIndex];
		assert.equal(names[moduleScope.kind], 'module');
		assert.equal(originalScopes[secondIndex], null);
		assert.equal(map.scopes[secondIndex], null);
	}
});
