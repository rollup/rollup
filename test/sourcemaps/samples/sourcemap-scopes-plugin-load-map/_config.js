const assert = require('node:assert/strict');
const { encode } = require('@jridgewell/sourcemap-codec');
const { default: MagicString } = require('magic-string');
const { decodeScopes } = require('../../decodedScopes.js');

const loadedCode =
	"export const first = 'a';\nexport const second = 'b';\nconsole.log(first, second);\n";

// A module scope spanning the whole file of "src/b.js".
const loadScopes = 'BGAAA,CCA';
// A scope tree of the transform, whose end position must never reach the final map.
const transformScopes = 'BGAAA,CFA';

const loadMap = {
	version: 3,
	file: 'main.js',
	mappings: encode([[[0, 0, 0, 0]], [[0, 1, 0, 0]], [[0, 0, 1, 0]]]),
	names: ['module'],
	scopes: [null, loadScopes],
	sourceRoot: 'src',
	sources: ['a.js', 'b.js'],
	sourcesContent: [
		"export const first = 'a';\nexport const firstCopy = first;\n",
		"export const second = 'b';\nexport const secondCopy = second;\n"
	]
};

module.exports = defineTest({
	description: 'uses the scopes of the bottom-most sourcemap of a module from its load hook',
	formats: ['es'],
	options: {
		plugins: [
			{
				name: 'load-with-scopes',
				load(id) {
					return id.endsWith('main.js') ? { code: loadedCode, map: loadMap } : null;
				},
				transform(code, id) {
					if (!id.endsWith('main.js')) return null;
					const magicString = new MagicString(code);
					magicString.append('\n// transformed by a plugin');
					const map = magicString.generateMap({ hires: true });
					map.names = ['module'];
					map.scopes = [transformScopes];
					return { code: magicString.toString(), map };
				}
			}
		],
		output: { sourcemapScopes: true }
	},
	test(code, map) {
		const { names, originalScopes } = decodeScopes(map);
		assert.ok(code.includes("const second = 'b';"));
		assert.ok(code.includes('// transformed by a plugin'));
		assert.equal(originalScopes.length, map.sources.length);

		const firstIndex = map.sources.findIndex(source => source.endsWith('/src/a.js'));
		const secondIndex = map.sources.findIndex(source => source.endsWith('/src/b.js'));
		assert.ok(firstIndex >= 0, 'expected src/a.js in the sources');
		assert.ok(secondIndex >= 0, 'expected src/b.js in the sources');

		// The load hook's map is the bottom-most one, so only its second source has scopes.
		assert.equal(originalScopes[firstIndex], null);
		const [moduleScope] = originalScopes[secondIndex];
		assert.equal(names[moduleScope.kind], 'module');
		assert.deepEqual(moduleScope.start, { column: 0, line: 0 });
		assert.deepEqual(moduleScope.end, { column: 0, line: 2 });
	}
});
