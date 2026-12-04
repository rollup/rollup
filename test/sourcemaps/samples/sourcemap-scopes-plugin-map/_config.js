const assert = require('node:assert/strict');
const { decode } = require('@jridgewell/sourcemap-codec');
const { default: MagicString } = require('magic-string');

module.exports = defineTest({
	description: 'omits the scopes and ranges fields when no source has original scopes',
	formats: ['es'],
	options: {
		plugins: [
			{
				name: 'magic-string-transform',
				transform(code) {
					const magicString = new MagicString(code);
					return { code: magicString.toString(), map: magicString.generateMap({ hires: true }) };
				}
			}
		],
		output: { sourcemapScopes: true }
	},
	test(code, map) {
		assert.ok(code.includes('function multiply'));
		assert.ok(decode(map.mappings).length > 0);
		// The final source is the plugin's intermediate code, so there is no scope tree
		// that describes it and no generated range may refer to one.
		assert.equal(map.scopes, undefined);
		assert.equal(map.ranges, undefined);
	}
});
