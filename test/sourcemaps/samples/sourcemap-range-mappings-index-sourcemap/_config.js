const assert = require('node:assert/strict');
const path = require('node:path');
const { encode, encodeRangeMappings } = require('@jridgewell/sourcemap-codec');
// @ts-expect-error not included in types
const rollup = require('../../../../dist/rollup');
const { countRangeMappings } = require('../../assertComposedPositions');

const MAIN = path.join(__dirname, 'main.js');

function encodeMap(mappings, rangeMappings) {
	return {
		mappings: encode(mappings),
		names: [],
		rangeMappings: encodeRangeMappings(rangeMappings),
		sources: [MAIN],
		version: 3
	};
}

// The second section starts at the start of line 2, the third one partway
// through it after a range of the second section, which must end there.
const indexMap = {
	sections: [
		{ map: encodeMap([[[0, 0, 0, 0]]], [[0]]), offset: { column: 0, line: 0 } },
		{
			map: encodeMap(
				[
					[
						[0, 0, 2, 0],
						[8, 0, 2, 8]
					]
				],
				[[1]]
			),
			offset: { column: 0, line: 2 }
		},
		{ map: encodeMap([[[2, 0, 2, 22]]], [[0]]), offset: { column: 20, line: 2 } }
	],
	version: 3
};

const equivalentFlatMap = encodeMap(
	[[[0, 0, 0, 0]], [], [[0, 0, 2, 0], [8, 0, 2, 8], [20], [22, 0, 2, 22]]],
	[[0], [], [1, 3]]
);

function transformMainWith(map) {
	return {
		name: 'transform-main',
		transform(code, id) {
			return id === MAIN ? { code, map } : null;
		}
	};
}

module.exports = defineTest({
	description: 'composes range mappings in index sourcemaps like in the equivalent flat sourcemap',
	options: {
		plugins: [transformMainWith(indexMap)],
		output: { sourcemapRangeMappings: true }
	},
	async test(code, map, { fileName, format }) {
		const bundle = await rollup.rollup({
			input: MAIN,
			plugins: [transformMainWith(equivalentFlatMap)]
		});
		const {
			output: [chunk]
		} = await bundle.generate({
			file: path.join(__dirname, '_actual', fileName),
			format,
			sourcemap: true,
			sourcemapRangeMappings: true
		});

		assert.ok(countRangeMappings(map) > 0);
		assert.equal(map.mappings, chunk.map.mappings);
		assert.equal(map.rangeMappings, chunk.map.rangeMappings);
	}
});
