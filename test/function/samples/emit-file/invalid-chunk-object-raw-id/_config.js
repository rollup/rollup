module.exports = defineTest({
	description: 'throws for emitted chunk id objects with a non-string raw id',
	options: {
		plugins: [
			{
				name: 'test-plugin',
				buildStart() {
					this.emitFile({ type: 'chunk', id: { rawId: 42 } });
				}
			}
		]
	},
	error: {
		code: 'PLUGIN_ERROR',
		hook: 'buildStart',
		message: 'Emitted chunks need to have a valid module id, received {"rawId":42}',
		plugin: 'test-plugin',
		pluginCode: 'VALIDATION_ERROR'
	}
});
