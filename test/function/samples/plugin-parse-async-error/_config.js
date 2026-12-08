const assert = require('node:assert/strict');

module.exports = defineTest({
	description: 'rejects with a plugin error when async parsing fails',
	options: {
		plugins: [
			{
				name: 'test-plugin',
				async buildStart() {
					let parseResult;
					assert.doesNotThrow(() => {
						parseResult = this.parse('const answer = ;', { async: true });
					});
					await parseResult;
				}
			}
		]
	},
	error: {
		code: 'PLUGIN_ERROR',
		hook: 'buildStart',
		message: 'Expression expected',
		plugin: 'test-plugin',
		pluginCode: 'PARSE_ERROR',
		pos: 15
	}
});
