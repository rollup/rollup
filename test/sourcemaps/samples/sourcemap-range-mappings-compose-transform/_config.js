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
				map: magicString.generateMap({
					hires: 'experimental-range',
					includeContent: true,
					source: id
				})
			};
			assert.ok(transformed.map.rangeMappings, 'the transform emits range mappings');
			return { code: transformed.code, map: returnSourcemap ? transformed.map : null };
		}
	};
}

module.exports = defineTest({
	description: 'composes range mappings with the sourcemap of a transform hook',
	options: {
		plugins: [transformMain({ returnSourcemap: true })],
		output: { sourcemapRangeMappings: true }
	},
	async test(code, map, { fileName, format }) {
		assert.ok(countRangeMappings(map) > 0, 'the composed map keeps range mappings');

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

		assertComposedPositions(code, map, withoutTransformMap.map, { 'main.js': transformed });
		// The range over this line is cut where the transform replaced the string
		assertOriginalPositions(code, map, 'console.log(greeting)', {
			console: 'main.js:3:0',
			log: 'main.js:3:8',
			greeting: 'main.js:3:12',
			');': 'main.js:3:32'
		});
	}
});
