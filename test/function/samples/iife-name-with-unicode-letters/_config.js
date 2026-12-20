const assert = require('node:assert/strict');

module.exports = defineTest({
	description: 'allows non-ASCII letters in the name of an iife bundle',
	options: {
		output: { format: 'iife', name: 'ünï' },
		plugins: [
			{
				name: 'test',
				generateBundle(options, bundle) {
					assert.ok(bundle['main.js'].code.startsWith('var ünï = (function (exports) {'));
				}
			}
		]
	}
});
