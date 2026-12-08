const assert = require('node:assert/strict');
const path = require('node:path');
// @ts-expect-error not included in types
const rollup = require('../../../../dist/rollup');
const { assertComposedPositions, countRangeMappings } = require('../../assertComposedPositions');

const MAIN = path.join(__dirname, 'main.js');
let firstStep;

// The first step of a two-step pipeline: main.js is replaced by its own bundle.
function loadFirstStepBundle({ returnSourcemap }) {
	return {
		name: 'load-first-step-bundle',
		async load(id) {
			if (id !== MAIN) return null;
			const bundle = await rollup.rollup({ input: MAIN });
			const {
				output: [{ code, map }]
			} = await bundle.generate({ format: 'es', sourcemap: true, sourcemapRangeMappings: true });
			assert.ok(map.rangeMappings, 'the first step emits range mappings');
			firstStep = { code, map };
			return { code, map: returnSourcemap ? map : null };
		}
	};
}

module.exports = defineTest({
	description: 'composes range mappings across two rollup runs',
	options: {
		plugins: [loadFirstStepBundle({ returnSourcemap: true })],
		output: { sourcemapRangeMappings: true }
	},
	async test(code, map, { fileName, format }) {
		assert.ok(countRangeMappings(map) > 0, 'the composed map keeps range mappings');

		const bundle = await rollup.rollup({
			input: MAIN,
			plugins: [loadFirstStepBundle({ returnSourcemap: false })]
		});
		const {
			output: [secondStepAlone]
		} = await bundle.generate({
			file: path.join(__dirname, '_actual', fileName),
			format,
			sourcemap: true,
			sourcemapRangeMappings: true
		});
		assert.equal(secondStepAlone.code, code);

		assertComposedPositions(code, map, secondStepAlone.map, { 'main.js': firstStep });
	}
});
