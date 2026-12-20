const assert = require('node:assert');

module.exports = defineTest({
	description: 'does not mark the sanitizeFileName identity function as default when disabled',
	options: {
		output: {
			sanitizeFileName: false
		},
		plugins: [
			{
				name: 'test-plugin',
				renderStart(outputOptions) {
					assert.strictEqual(outputOptions.sanitizeFileName.isDefaultImplementation, undefined);
					assert.strictEqual(outputOptions.sanitizeFileName('a?b'), 'a?b');
				}
			}
		]
	}
});
