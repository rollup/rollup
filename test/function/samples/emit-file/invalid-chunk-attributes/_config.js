module.exports = defineTest({
	description: 'throws for emitted chunks with invalid attributes',
	options: {
		plugins: [
			{
				name: 'test-plugin',
				buildStart() {
					this.emitFile({ attributes: { type: 42 }, id: 'valid-id', type: 'chunk' });
				}
			}
		]
	},
	error: {
		code: 'PLUGIN_ERROR',
		hook: 'buildStart',
		message: 'Emitted chunks need to have valid attributes, received {"type":42}',
		plugin: 'test-plugin',
		pluginCode: 'VALIDATION_ERROR'
	}
});
