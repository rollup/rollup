const assert = require('node:assert/strict');

const warnings = [];

module.exports = defineTest({
	description:
		'omits the scopes with a warning when a plugin maps lines beyond the end of the code',
	formats: ['es'],
	options: {
		onwarn(warning) {
			warnings.push(warning);
		},
		output: {
			plugins: [
				{
					name: 'mapped-lines-beyond-code',
					renderChunk(code) {
						const lines = code.split('\n');
						const mappings = lines.map((line, lineIndex) => (line ? [[0, 0, lineIndex, 0]] : []));
						mappings.push([[0, 0, 0, 0]], [[0, 0, 0, 0]]);
						return {
							code,
							map: { mappings, names: [], sources: ['main.js'], version: 3 }
						};
					}
				}
			]
		}
	},
	test(_code, map) {
		const emittedWarnings = warnings.splice(0);
		assert.equal(emittedWarnings.length, 1);
		assert.equal(emittedWarnings[0].code, 'SOURCEMAP_SCOPES_BROKEN');
		assert.match(
			emittedWarnings[0].message,
			/Omitted the sourcemap scopes of chunk "main" as they could not be generated: Cannot derive ranges for mappings beyond the end of the code at line \d+\./u
		);
		assert.equal(map.scopes, undefined);
		assert.equal(map.ranges, undefined);
	}
});
