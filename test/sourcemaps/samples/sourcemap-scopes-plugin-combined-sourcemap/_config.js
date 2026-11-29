const assert = require('node:assert/strict');
const { encode } = require('@jridgewell/sourcemap-codec');
const { default: MagicString } = require('magic-string');
const { decodeScopes } = require('../../decodedScopes.js');

const loadedCode =
	'export function double(value) {\n\treturn value * 2;\n}\n\nconsole.log(double(1));\n';

// A module scope spanning the whole original file.
const loadMap = {
	version: 3,
	file: 'transformed.js',
	mappings: encode([[[0, 0, 0, 0]], [[0, 0, 1, 0]], [[0, 0, 2, 0]], [[0, 0, 3, 0]]]),
	names: ['module'],
	scopes: ['BGAAA,CEA'],
	sources: ['original.js'],
	sourcesContent: [loadedCode]
};

const transformWithComment = (code, comment) => {
	const magicString = new MagicString(code);
	magicString.appendLeft(0, `${comment}\n`);
	return { code: magicString.toString(), map: magicString.generateMap({ hires: true }) };
};

let combinedScopes = null;

module.exports = defineTest({
	description: 'keeps the plugin scopes of the combined sourcemap a transform reads',
	formats: ['es'],
	options: {
		plugins: [
			{
				name: 'load-with-scopes',
				load(id) {
					return id.endsWith('transformed.js') ? { code: loadedCode, map: loadMap } : null;
				},
				transform(code, id) {
					return id.endsWith('transformed.js') ? transformWithComment(code, '// first') : null;
				}
			},
			{
				name: 'combined-sourcemap',
				transform(code, id) {
					if (!id.endsWith('transformed.js')) return null;
					combinedScopes = this.getCombinedSourcemap().scopes;
					return transformWithComment(code, '// second');
				}
			}
		],
		output: { sourcemapScopes: true }
	},
	test(code, map) {
		const { names, originalScopes } = decodeScopes(map);
		assert.ok(code.includes('// first'));
		assert.ok(code.includes('// second'));
		assert.equal(originalScopes.length, map.sources.length);
		assert.deepEqual(combinedScopes, ['BGAAA,CEA']);

		// Reading the combined map replaces the chain of the module, so the scopes of the
		// module's bottom-most map have to be part of the combined map to survive.
		const originalIndex = map.sources.findIndex(source => source.endsWith('/original.js'));
		assert.ok(originalIndex >= 0, 'expected original.js in the sources');
		const [moduleScope] = originalScopes[originalIndex];
		assert.equal(names[moduleScope.kind], 'module');
		assert.deepEqual(moduleScope.start, { column: 0, line: 0 });
		assert.deepEqual(moduleScope.end, { column: 0, line: 4 });
	}
});
