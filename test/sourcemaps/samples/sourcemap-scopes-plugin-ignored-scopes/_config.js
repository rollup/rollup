const assert = require('node:assert/strict');
const { default: MagicString } = require('magic-string');
const { decodeScopes, flattenScopes } = require('../../decodedScopes.js');

const getSourceIndex = (map, fileName) =>
	map.sources.findIndex(source => source.endsWith(`/${fileName}`) || source === fileName);

// A correct scope tree for the code the second transform receives, which is the code of the
// first transform and therefore never a source of the bundle.
const intermediateScopes = 'BGBAA,BHAHEC,DG,CCB,CBA';
const intermediateNames = ['module', 'function', 'double', 'value'];

module.exports = defineTest({
	description: 'ignores scopes that are not part of the bottom-most sourcemap of a module',
	formats: ['es'],
	options: {
		plugins: [
			{
				name: 'first-transform',
				transform(code, id) {
					if (!id.endsWith('transformed.js')) return null;
					const magicString = new MagicString(code);
					magicString.appendLeft(0, '// first transform\n');
					return { code: magicString.toString(), map: magicString.generateMap({ hires: true }) };
				}
			},
			{
				name: 'second-transform',
				transform(code, id) {
					if (!id.endsWith('transformed.js')) return null;
					const magicString = new MagicString(code);
					magicString.appendLeft(0, '// second transform\n');
					const map = magicString.generateMap({ hires: true });
					map.names = [...intermediateNames];
					map.scopes = [intermediateScopes];
					return { code: magicString.toString(), map };
				}
			}
		],
		output: { sourcemapScopes: true }
	},
	test(code, map) {
		const { generatedRanges, originalScopes } = decodeScopes(map);
		assert.ok(code.includes('// first transform'));
		assert.ok(code.includes('// second transform'));
		assert.equal(originalScopes.length, map.sources.length);

		// Only the first transform's map describes the final source, and it has no scopes.
		const transformedIndex = getSourceIndex(map, 'transformed.js');
		assert.equal(originalScopes[transformedIndex], null);
		assert.ok(originalScopes[getSourceIndex(map, 'main.js')]);
		assert.ok(
			flattenScopes(generatedRanges).every(
				range => !range.definition || range.definition.source !== transformedIndex
			)
		);
	}
});
