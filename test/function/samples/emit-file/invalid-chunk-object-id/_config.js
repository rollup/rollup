module.exports = defineTest({
	description: 'throws for invalid chunk id objects',
	options: {
		plugins: [
			{
				name: 'test-plugin',
				buildStart() {
					this.emitFile({ type: 'chunk', id: { attributes: {} } });
				}
			}
		]
	},
	error: {
		code: 'PLUGIN_ERROR',
		hook: 'buildStart',
		message: 'Emitted chunks need to have a valid module id, received "[object Object]"',
		plugin: 'test-plugin',
		pluginCode: 'VALIDATION_ERROR'
	}
});
