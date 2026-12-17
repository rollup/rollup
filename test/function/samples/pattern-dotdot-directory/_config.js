const assert = require('node:assert/strict');

module.exports = defineTest({
	description: 'allows entry file name patterns in a directory starting with two dots',
	options: {
		output: { entryFileNames: '..foo/[name].js' }
	},
	async bundle(bundle) {
		const { output } = await bundle.generate({ entryFileNames: '..foo/[name].js' });
		assert.equal(output[0].fileName, '..foo/main.js');
	}
});
