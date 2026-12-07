const assert = require('node:assert/strict');

module.exports = defineTest({
	description:
		'omits the scopes with a warning when the sourcemap of a plugin cannot be used to generate them',
	formats: ['es'],
	options: {
		onwarn(warning) {
			assert.equal(warning.code, 'SCOPES_BROKEN');
		},
		output: {
			plugins: [
				{
					name: 'invalid-mapping',
					renderChunk(code) {
						return {
							code,
							map: { mappings: [[[-1, 0, 0, 0]]], names: [], sources: ['main.js'], version: 3 }
						};
					}
				}
			]
		}
	},
	test(code, map) {
		assert.equal(map.scopes, undefined);
		assert.equal(map.ranges, undefined);
	}
});
