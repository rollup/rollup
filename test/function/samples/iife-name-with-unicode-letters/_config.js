const assert = require('node:assert');

module.exports = defineTest({
	description: 'allows non-ASCII letters in the name of an iife bundle',
	options: {
		output: { format: 'iife', name: 'ünï' },
		plugins: [
			{
				name: 'test',
				// Expose the variable declared by the iife bundle to the test
				renderChunk: code => `${code}\nmodule.exports = ünï;`
			}
		]
	},
	exports(exports) {
		assert.deepStrictEqual({ ...exports }, { value: 42 });
	}
});
