const assert = require('node:assert');

module.exports = defineTest({
	description: 'does not mark a custom sanitizeFileName implementation as default',
	options: {
		output: {
			sanitizeFileName: name => name.replace(/a/g, '_')
		},
		plugins: [
			{
				name: 'test-plugin',
				renderStart(outputOptions) {
					assert.strictEqual(outputOptions.sanitizeFileName.isDefaultImplementation, undefined);
				}
			}
		]
	}
});
