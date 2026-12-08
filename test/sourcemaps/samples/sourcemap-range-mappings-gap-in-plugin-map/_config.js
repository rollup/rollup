const assert = require('node:assert/strict');
const path = require('node:path');
const { decode } = require('@jridgewell/sourcemap-codec');
// @ts-expect-error not included in types
const rollup = require('../../../../dist/rollup');
const {
	assertComposedPositions,
	assertOriginalPositions
} = require('../../assertComposedPositions');

const MAIN = path.join(__dirname, 'main.js');
let transformed;

// Maps `console.log('hello from main.js');` with a range up to `log(`, which
// is unmapped, and a point after it.
function transformWithGap({ returnSourcemap }) {
	return {
		name: 'transform-with-gap',
		transform(code, id) {
			if (id !== MAIN) return null;
			transformed = {
				code,
				map: {
					mappings: ';;AAEA,Q,IAAY',
					names: [],
					rangeMappings: ';;A',
					sources: [id],
					version: 3
				}
			};
			return { code, map: returnSourcemap ? transformed.map : null };
		}
	};
}

module.exports = defineTest({
	description: 'leaves positions unmapped where a range covers a gap in a plugin sourcemap',
	options: {
		plugins: [transformWithGap({ returnSourcemap: true })],
		output: { sourcemapRangeMappings: true }
	},
	async test(code, map, { fileName, format }) {
		assert.ok(
			decode(map.mappings).some(line => line.some(segment => segment.length === 1)),
			'the gap ends the mapping before it'
		);

		const bundle = await rollup.rollup({
			input: MAIN,
			plugins: [transformWithGap({ returnSourcemap: false })]
		});
		const {
			output: [withoutTransformMap]
		} = await bundle.generate({
			file: path.join(__dirname, '_actual', fileName),
			format,
			sourcemap: true,
			sourcemapRangeMappings: true
		});

		assertComposedPositions(code, map, withoutTransformMap.map, { 'main.js': transformed });
		assertOriginalPositions(code, map, "console.log('hello from main.js')", {
			console: 'main.js:3:0',
			'log(': null,
			"'hello": 'main.js:3:12',
			');': 'main.js:3:12'
		});
	}
});
