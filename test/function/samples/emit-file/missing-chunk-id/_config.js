module.exports = defineTest({
	description: 'throws for missing chunk ids',
	options: {
		plugins: [
			{
				name: 'test-plugin',
				buildStart() {
					this.emitFile({ type: 'chunk' });
				}
			}
		]
	},
	error: {
		code: 'PLUGIN_ERROR',
		hook: 'buildStart',
		message: 'Emitted chunks need to have a valid module id, received undefined',
		plugin: 'test-plugin',
		pluginCode: 'VALIDATION_ERROR'
	}
});
