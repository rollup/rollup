const assert = require('node:assert/strict');

module.exports = defineTest({
	description:
		'does not add the exports of another entry point to an entry chunk when entries import each other',
	options: {
		input: ['main.js', 'cli.js']
	},
	warnings(warnings) {
		assert.deepStrictEqual(
			warnings.map(({ code }) => code),
			['CIRCULAR_DEPENDENCY']
		);
	},
	exports(exports) {
		assert.deepStrictEqual(Object.keys(exports).sort(), ['build']);
	},
	async bundle(bundle) {
		const { output } = await bundle.generate({ format: 'es' });
		const exportsByFileName = Object.fromEntries(
			output.map(({ fileName, exports }) => [fileName, exports])
		);
		assert.deepStrictEqual(exportsByFileName['main.js'], ['build']);
		assert.deepStrictEqual(exportsByFileName['cli.js'], ['log', 'run']);
	}
});
