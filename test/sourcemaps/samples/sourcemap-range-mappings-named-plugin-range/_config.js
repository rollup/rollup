const assert = require('node:assert/strict');
const path = require('node:path');
const { decode } = require('@jridgewell/sourcemap-codec');
// @ts-expect-error not included in types
const rollup = require('../../../../dist/rollup');

const MAIN = path.join(__dirname, 'main.js');

const nameWholeModule = {
	name: 'name-whole-module',
	transform(code, id) {
		if (id !== MAIN) return null;
		return {
			code,
			map: { mappings: 'AAAAA', names: ['wrapper'], rangeMappings: 'A', sources: [id], version: 3 }
		};
	}
};

function getOriginalPositionsNamedWrapper(map) {
	return decode(map.mappings)
		.flat()
		.filter(segment => segment.length === 5 && map.names[segment[4]] === 'wrapper')
		.map(segment => [segment[2], segment[3]]);
}

module.exports = defineTest({
	description:
		'keeps the name of a range mapping in a plugin sourcemap only where the range starts',
	formats: ['es'],
	options: {
		plugins: [nameWholeModule],
		output: { sourcemapRangeMappings: true }
	},
	async test(code, map, { fileName }) {
		const bundle = await rollup.rollup({ input: MAIN, plugins: [nameWholeModule] });
		const {
			output: [chunkWithoutRangeMappings]
		} = await bundle.generate({
			file: path.join(__dirname, '_actual', fileName),
			format: 'es',
			sourcemap: true
		});

		for (const sourcemap of [map, chunkWithoutRangeMappings.map]) {
			assert.deepEqual(getOriginalPositionsNamedWrapper(sourcemap), [[0, 0]]);
		}
	}
});
