const path = require('node:path');
// @ts-expect-error not included in types
const rollup = require('../../../../dist/rollup');
const { assertComposedPositions } = require('../../assertComposedPositions');

let renderChunkStep;

// A single range covers the whole chunk, so the mappings have a single line.
const mapWholeChunk = {
	name: 'map-whole-chunk',
	renderChunk(code) {
		const map = {
			mappings: 'AAAA',
			names: [],
			rangeMappings: 'A',
			sources: ['chunk.js'],
			version: 3
		};
		renderChunkStep = { chunkCode: code, map };
		return { code, map };
	}
};

module.exports = defineTest({
	description: 'lets a final range mapping of a renderChunk sourcemap run to the end of the chunk',
	options: {
		plugins: [mapWholeChunk],
		output: { sourcemapRangeMappings: true }
	},
	async test(code, map, { fileName, format }) {
		const bundle = await rollup.rollup({ input: path.join(__dirname, 'main.js') });
		const {
			output: [chunk]
		} = await bundle.generate({
			file: path.join(__dirname, '_actual', fileName),
			format,
			sourcemap: true,
			sourcemapRangeMappings: true
		});

		assertComposedPositions(code, map, renderChunkStep.map, {
			'chunk.js': { code: renderChunkStep.chunkCode, map: chunk.map }
		});
	}
});
