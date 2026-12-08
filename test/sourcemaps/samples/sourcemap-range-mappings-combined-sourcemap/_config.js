const assert = require('node:assert/strict');
const path = require('node:path');
const { default: MagicString } = require('magic-string');
const { assertComposedPositions, countRangeMappings } = require('../../assertComposedPositions');

const MAIN = path.join(__dirname, 'main.js');
let transformed;
let combinedSourcemap;

module.exports = defineTest({
	description: 'keeps the range mappings of transform sourcemaps in the combined sourcemap',
	formats: ['es'],
	options: {
		plugins: [
			{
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
					return transformed;
				}
			},
			{
				name: 'read-combined-sourcemap',
				transform(_code, id) {
					if (id === MAIN) combinedSourcemap = this.getCombinedSourcemap();
					return null;
				}
			}
		]
	},
	test() {
		assert.ok(countRangeMappings(combinedSourcemap) > 0, 'the combined sourcemap has ranges');
		assertComposedPositions(transformed.code, combinedSourcemap, transformed.map, {});
	}
});
