const assert = require('node:assert/strict');
const path = require('node:path');
const { default: MagicString } = require('magic-string');
// @ts-expect-error not included in types
const rollup = require('../../../../dist/rollup');
const { assertComposedPositions, countRangeMappings } = require('../../assertComposedPositions');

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
		renderChunkStep = { chunkCode: code, map };
		return { code: magicString.toString(), map };
	}
};

module.exports = defineTest({
	description: 'composes range mappings with the sourcemap of a renderChunk hook',
	options: {
		plugins: [addBanner],
		output: { sourcemapRangeMappings: true }
	},
	async test(code, map, { fileName, format }) {
		assert.ok(countRangeMappings(map) > 0, 'the composed map keeps range mappings');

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
