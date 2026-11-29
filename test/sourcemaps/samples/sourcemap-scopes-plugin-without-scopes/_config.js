const assert = require('node:assert/strict');
const { default: MagicString } = require('magic-string');
const { decodeScopes, flattenScopes } = require('../../decodedScopes.js');

const getSourceIndex = (map, fileName) =>
	map.sources.findIndex(source => source.endsWith(`/${fileName}`) || source === fileName);

module.exports = defineTest({
	description: 'omits scopes for a plugin sourcemap without original scopes',
	formats: ['es'],
	options: {
		plugins: [
			{
				name: 'transform-without-scopes',
				transform(code, id) {
					if (!id.endsWith('transformed.js')) return null;
					const magicString = new MagicString(code);
					magicString.appendLeft(0, '// transformed by a plugin\n');
					return { code: magicString.toString(), map: magicString.generateMap({ hires: true }) };
				}
			}
		],
		output: { sourcemapScopes: true }
	},
	test(code, map) {
		const { generatedRanges, originalScopes } = decodeScopes(map);
		assert.ok(code.includes('// transformed by a plugin'));
		assert.equal(originalScopes.length, map.sources.length);

		// The plugin map does not declare original scopes and the scopes derived from the
		// module's AST describe the transformed code, so the source stays without scopes.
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
