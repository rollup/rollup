const assert = require('node:assert/strict');
const { encode } = require('@jridgewell/sourcemap-codec');
const { decodeScopes } = require('../../../helpers/decodedScopes.js');

const loadedCode = "console.log('first');\nconsole.log('second');\n";

// The first generated line maps to the second source, so the emitted sources are ordered
// differently from the sources of the plugin map. The plugin's first source has a module
// scope, its second source a function scope.
const loadMap = {
	version: 3,
	file: 'main.js',
	mappings: encode([[[0, 1, 0, 0]], [[0, 0, 0, 0]]]),
	names: ['module', 'function'],
	scopes: ['BCAAA,CBA', 'BGAAC,CBA'],
	sources: ['first.js', 'second.js'],
	sourcesContent: ['first\n', 'second\n']
};

module.exports = defineTest({
	description: 'assigns the scopes of a bottom map by the source order of the emitted mappings',
	formats: ['es'],
	options: {
		plugins: [
			{
				name: 'reordered-load-map',
				load(id) {
					return id.endsWith('main.js') ? { code: loadedCode, map: loadMap } : null;
				}
			}
		]
	},
	test(code, map) {
		const { names, originalScopes } = decodeScopes(map);
		assert.ok(code.includes("console.log('second')"));
		const secondIndex = map.sources.findIndex(source => source.endsWith('/second.js'));
		const firstIndex = map.sources.findIndex(source => source.endsWith('/first.js'));
		assert.ok(secondIndex < firstIndex, 'expected the sources in the order of their mappings');
		assert.equal(originalScopes.length, map.sources.length);

		// The scope trees follow their sources, not the order in the plugin map.
		assert.equal(names[originalScopes[secondIndex][0].kind], 'function');
		assert.equal(names[originalScopes[firstIndex][0].kind], 'module');
	}
});
