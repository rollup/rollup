const assert = require('node:assert/strict');
const { default: MagicString } = require('magic-string');
const { decodeScopes } = require('../../decodedScopes.js');

const getSourceIndex = (map, fileName) =>
	map.sources.findIndex(source => source.endsWith(`/${fileName}`) || source === fileName);

module.exports = defineTest({
	description: 'ignores plugin scopes that cannot be decoded',
	formats: ['es'],
	options: {
		plugins: [
			{
				name: 'malformed-scopes',
				transform(code, id) {
					if (!id.endsWith('transformed.js')) return null;
					const magicString = new MagicString(code);
					const map = magicString.generateMap({ hires: true });
					map.scopes = ['B'];
					return { code: magicString.toString(), map };
				}
			}
		],
		output: { sourcemapScopes: true }
	},
	test(code, map) {
		const { originalScopes } = decodeScopes(map);
		assert.ok(code.includes('function double'));
		assert.equal(originalScopes.length, map.sources.length);

		// A scope tree that cannot be decoded provides no scope information for its source.
		assert.equal(originalScopes[getSourceIndex(map, 'transformed.js')], null);
		assert.ok(originalScopes[getSourceIndex(map, 'main.js')]);
	}
});
