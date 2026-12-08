const path = require('node:path');
// @ts-expect-error not included in types
const rollup = require('../../../../dist/rollup');
const { assertComposedPositions } = require('../../assertComposedPositions');

const MAIN = path.join(__dirname, 'main.js');
let transformed;

// A single range covers the whole module, so its mappings stop at the first
// line, while its range mappings list more lines than its mappings have.
function identityTransform({ returnSourcemap }) {
	return {
		name: 'identity-transform',
		transform(code, id) {
			if (id !== MAIN) return null;
			transformed = {
				code,
				map: { mappings: 'AAAA', names: [], rangeMappings: 'A;;A', sources: [id], version: 3 }
			};
			return { code, map: returnSourcemap ? transformed.map : null };
		}
	};
}

module.exports = defineTest({
	description: 'handles a plugin sourcemap whose mappings stop before the code does',
	options: {
		plugins: [identityTransform({ returnSourcemap: true })],
		output: { sourcemapRangeMappings: true }
	},
	async test(code, map, { fileName, format }) {
		const bundle = await rollup.rollup({
			input: MAIN,
			plugins: [identityTransform({ returnSourcemap: false })]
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
	}
});
