const assert = require('node:assert/strict');

const warnings = [];

module.exports = defineTest({
	description:
		'omits the scopes with a warning when the sourcemap of a plugin cannot be used to generate them',
	formats: ['es'],
	options: {
		onwarn(warning) {
			warnings.push(warning);
		},
		output: {
			sourcemapScopes: true,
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
		const emittedWarnings = warnings.splice(0);
		assert.equal(emittedWarnings.length, 1);
		assert.equal(emittedWarnings[0].code, 'SCOPES_BROKEN');
		assert.equal(
			emittedWarnings[0].message,
			'Omitted the sourcemap scopes of chunk "main" as they could not be generated: Cannot encode the value -1 as an unsigned VLQ.'
		);
		assert.equal(map.scopes, undefined);
		assert.equal(map.ranges, undefined);
	}
});
