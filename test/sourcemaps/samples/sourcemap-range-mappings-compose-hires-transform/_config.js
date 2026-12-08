const assert = require('node:assert/strict');
const path = require('node:path');
const { default: MagicString } = require('magic-string');
// @ts-expect-error not included in types
const rollup = require('../../../../dist/rollup');
const {
	assertComposedPositions,
	assertOriginalPositions,
	countRangeMappings
} = require('../../assertComposedPositions');

const MAIN = path.join(__dirname, 'main.js');
let transformed;

function transformMain({ returnSourcemap }) {
	return {
		name: 'transform-main',
		transform(code, id) {
			if (id !== MAIN) return null;
			const magicString = new MagicString(code);
			magicString.prepend("const greeting = 'hi';\n");
			const message = "'hello from main.js'";
			const messageStart = code.indexOf(message);
			magicString.overwrite(messageStart, messageStart + message.length, 'greeting');
			transformed = {
				code: magicString.toString(),
				map: magicString.generateMap({ hires: true, includeContent: true, source: id })
			};
			return { code: transformed.code, map: returnSourcemap ? transformed.map : null };
		}
	};
}

module.exports = defineTest({
	description: 'splits range mappings into the mappings of a transform sourcemap without ranges',
	options: {
		plugins: [transformMain({ returnSourcemap: true })],
		output: { sourcemapRangeMappings: true }
	},
	async test(code, map, { fileName, format }) {
		const bundle = await rollup.rollup({
			input: MAIN,
			plugins: [transformMain({ returnSourcemap: false })]
		});
		const {
			output: [withoutTransformMap]
		} = await bundle.generate({
			file: path.join(__dirname, '_actual', fileName),
			format,
			sourcemap: true,
			sourcemapRangeMappings: true
		});
		assert.equal(withoutTransformMap.code, code);
		assert.ok(
			countRangeMappings(map) < countRangeMappings(withoutTransformMap.map),
			'ranges over main.js are split into points'
		);

		assertComposedPositions(code, map, withoutTransformMap.map, { 'main.js': transformed });
		// The range over this line is split into the transform's mappings
		assertOriginalPositions(code, map, 'console.log(greeting)', {
			console: 'main.js:3:0',
			log: 'main.js:3:8',
			greeting: 'main.js:3:12',
			');': 'main.js:3:32'
		});
	}
});
