module.exports = defineTest({
	description: 'throws for emitted chunk id objects with invalid attributes',
	options: {
		plugins: [
			{
				name: 'test-plugin',
				buildStart() {
					this.emitFile({
						type: 'chunk',
						id: { attributes: { type: 42 }, rawId: 'valid-id' }
					});
				}
			}
		]
	},
	error: {
		code: 'PLUGIN_ERROR',
		hook: 'buildStart',
		message:
			'Emitted chunks need to have a valid module id, received {"attributes":{"type":42},"rawId":"valid-id"}',
		plugin: 'test-plugin',
		pluginCode: 'VALIDATION_ERROR'
	}
});
