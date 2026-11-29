const assert = require('node:assert/strict');
const MagicString = require('magic-string').default;
const { decodeScopes, flattenScopes } = require('../../decodedScopes.js');

module.exports = defineTest({
	description: 'omits bindings when a renderChunk sourcemap may have renamed variables',
	formats: ['es'],
	options: {
		output: {
			plugins: [
				{
					name: 'rename-in-render-chunk',
					renderChunk(code) {
						const magicString = new MagicString(code);
						const index = code.indexOf('add');
						magicString.overwrite(index, index + 'add'.length, 'renamed', { storeName: true });
						return { code: magicString.toString(), map: magicString.generateMap({ hires: true }) };
					}
				}
			],
			sourcemapScopes: true
		}
	},
	test(code, map) {
		const { generatedRanges } = decodeScopes(map);
		assert.ok(code.includes('renamed'));
		assert.ok(generatedRanges.length > 0);

		// The scopes still describe the original module, but the expressions Rollup resolved
		// for its variables refer to names the plugin may have replaced.
		for (const range of flattenScopes(generatedRanges)) {
			for (const binding of range.bindings ?? []) {
				assert.equal(binding, 0);
			}
		}
	}
});
