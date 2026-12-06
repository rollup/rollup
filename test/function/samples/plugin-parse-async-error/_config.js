module.exports = defineTest({
	description: 'rejects with a plugin error when async parsing fails',
	options: {
		plugins: [
			{
				name: 'test-plugin',
				async buildStart() {
					await this.parse('const answer = ;', { async: true });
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
