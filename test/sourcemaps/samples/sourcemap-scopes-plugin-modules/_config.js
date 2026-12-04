const assert = require('node:assert/strict');
const MagicString = require('magic-string').default;
const { decodeScopes } = require('../../decodedScopes.js');

const getSourceIndex = (map, fileName) =>
	map.sources.findIndex(source => source.endsWith(`/${fileName}`) || source === fileName);

module.exports = defineTest({
	description: 'does not let generated ranges cover sources that have no scopes',
	formats: ['es'],
	options: {
		plugins: [
			{
				name: 'magic-string-transform',
				transform(code, id) {
					if (!id.endsWith('with-plugin-map.js')) return null;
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
		assert.equal(originalScopes.length, map.sources.length);

		// The transformed module is the only one whose sourcemap comes from a plugin, so it
		// is the only source without original scopes.
		const transformedIndex = getSourceIndex(map, 'with-plugin-map.js');
		for (const [sourceIndex, scopes] of originalScopes.entries()) {
			if (sourceIndex === transformedIndex) {
				assert.equal(scopes, null);
			} else {
				assert.ok(scopes, `expected scopes for ${map.sources[sourceIndex]}`);
			}
		}

		// The remaining modules still get one top level range each, and those ranges must
		// not extend over the code of the transformed module.
		assert.deepEqual(
			generatedRanges.map(range => range.definition.source),
			[getSourceIndex(map, 'after.js'), getSourceIndex(map, 'main.js')]
		);
		assert.ok(code.includes('// transformed by a plugin'));
	}
});
