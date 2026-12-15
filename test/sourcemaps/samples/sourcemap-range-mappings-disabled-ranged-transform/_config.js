const assert = require('node:assert/strict');
const path = require('node:path');
const { default: MagicString } = require('magic-string');
// @ts-expect-error not included in types
const rollup = require('../../../../dist/rollup');
const { assertComposedPositions } = require('../../assertComposedPositions');

const MAIN = path.join(__dirname, 'main.js');
let transformed;

function transformMain({ returnSourcemap }) {
	return {
		name: 'transform-main',
		transform(code, id) {
			if (id !== MAIN) return null;
			const magicString = new MagicString(code);
			magicString.prepend("const greeting = 'hi';\n");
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
	description:
		'resolves positions inside range mappings of a transform sourcemap without emitting range mappings',
	options: {
		plugins: [transformMain({ returnSourcemap: true })]
	},
	async test(code, map, { fileName, format }) {
		assert.equal(map.rangeMappings, undefined);

		const bundle = await rollup.rollup({
			input: MAIN,
			plugins: [transformMain({ returnSourcemap: false })]
		});
		const {
			output: [withoutTransformMap]
		} = await bundle.generate({
			file: path.join(__dirname, '_actual', fileName),
			format,
			sourcemap: true
		});

		assertComposedPositions(code, map, withoutTransformMap.map, { 'main.js': transformed });
	}
});
