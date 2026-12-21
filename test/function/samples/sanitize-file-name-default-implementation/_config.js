const assert = require('node:assert');

module.exports = defineTest({
	description: 'marks the default sanitizeFileName implementation in normalized output options',
	options: {
		plugins: [
			{
				name: 'test-plugin',
				renderStart(outputOptions) {
					assert.strictEqual(outputOptions.sanitizeFileName.isDefaultImplementation, true);
					assert.strictEqual(outputOptions.sanitizeFileName('a?b'), 'a_b');
				}
			}
		]
	}
});
