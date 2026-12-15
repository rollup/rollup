const assert = require('node:assert/strict');
const { decode } = require('@jridgewell/sourcemap-codec');

module.exports = defineTest({
	description: 'keeps the name of a range mapping only where the range starts when it is split',
	formats: ['es'],
	options: {
		plugins: [
			{
				name: 'name-whole-chunk',
				renderChunk(code) {
					return {
						code,
						map: {
							mappings: 'AAAAA',
							names: ['wrapper'],
							rangeMappings: 'A',
							sources: ['chunk.js'],
							version: 3
						}
					};
				}
			}
		],
		output: { sourcemapRangeMappings: true }
	},
	test(code, map) {
		const namedSegments = decode(map.mappings).flatMap((segments, line) =>
			segments
				.filter(segment => segment.length === 5 && map.names[segment[4]] === 'wrapper')
				.map(segment => [line, segment[0]])
		);
		assert.ok(decode(map.mappings).flat().length > 1, 'the range is split');
		assert.deepEqual(namedSegments, [[0, 0]]);
	}
});
