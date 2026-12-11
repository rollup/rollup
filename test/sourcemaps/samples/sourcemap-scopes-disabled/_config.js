const assert = require('node:assert/strict');
const { decode } = require('@jridgewell/sourcemap-codec');

module.exports = defineTest({
	description: 'omits the scopes and ranges fields when they are disabled',
	formats: ['es'],
	options: {
		output: { sourcemapScopes: false }
	},
	test(code, map) {
		assert.ok(code.includes('function outer'));
		assert.ok(decode(map.mappings).length > 0);
		assert.equal(map.scopes, undefined);
		assert.equal(map.ranges, undefined);
	}
});
