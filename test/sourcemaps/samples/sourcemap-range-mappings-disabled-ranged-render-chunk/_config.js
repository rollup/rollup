const assert = require('node:assert/strict');
const path = require('node:path');
const { default: MagicString } = require('magic-string');
// @ts-expect-error not included in types
const rollup = require('../../../../dist/rollup');
const { assertComposedPositions } = require('../../assertComposedPositions');

let renderChunkStep;

const addBanner = {
	name: 'add-banner',
	renderChunk(code) {
		const magicString = new MagicString(code);
		magicString.prepend('/* banner */\n');
		const map = magicString.generateMap({
			hires: 'experimental-range',
			includeContent: true,
			source: 'chunk.js'
		});
		assert.ok(map.rangeMappings, 'the renderChunk hook emits range mappings');
		renderChunkStep = { chunkCode: code, map };
		return { code: magicString.toString(), map };
	}
};

module.exports = defineTest({
	description:
		'traces range mappings of a renderChunk sourcemap into points when output.sourcemapRangeMappings is false',
	options: {
		plugins: [addBanner]
	},
	async test(code, map, { fileName, format }) {
		assert.equal(map.rangeMappings, undefined);

		const bundle = await rollup.rollup({ input: path.join(__dirname, 'main.js') });
		const {
			output: [chunk]
		} = await bundle.generate({
			file: path.join(__dirname, '_actual', fileName),
			format,
			sourcemap: true
		});

		assertComposedPositions(code, map, renderChunkStep.map, {
			'chunk.js': { code: renderChunkStep.chunkCode, map: chunk.map }
		});
	}
});
