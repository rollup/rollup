const assert = require('node:assert/strict');
const path = require('node:path');
const { decode } = require('@jridgewell/sourcemap-codec');

const MAIN = path.join(__dirname, 'main.js');

module.exports = defineTest({
	description:
		'maps a position before the first range mapping of its line in a plugin sourcemap to the range start',
	formats: ['es'],
	options: {
		plugins: [
			{
				name: 'range-after-line-start',
				transform(code, id) {
					if (id !== MAIN) return null;
					// `console.log(…)` is only mapped from column 4 on, by a range.
					return {
						code,
						map: {
							mappings: ';;IAAA',
							names: [],
							rangeMappings: ';;A',
							sources: [id],
							version: 3
						}
					};
				}
			}
		]
	},
	test(code, map) {
		const mainSourceIndex = map.sources.findIndex(source => source.endsWith('main.js'));
		const consoleLine = code.split('\n').findIndex(line => line.startsWith('console.log'));
		const [firstSegment] = decode(map.mappings)[consoleLine];
		assert.deepEqual(firstSegment, [0, mainSourceIndex, 0, 0]);
	}
});
