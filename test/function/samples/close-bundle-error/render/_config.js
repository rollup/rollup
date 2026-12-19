const assert = require('node:assert/strict');

let cleanupCalls = 0;
let cleanupError;
let shouldFailRendering = false;

module.exports = defineTest({
	description: 'preserves the rendering error when closeBundle rejects',
	options: {
		plugins: [
			{
				name: 'primary',
				renderChunk() {
					if (shouldFailRendering) {
						this.error({ code: 'PRIMARY_FAILURE', message: 'rendering failed' });
					}
				}
			},
			{
				name: 'cleanup',
				closeBundle(error) {
					cleanupCalls++;
					cleanupError = error;
					this.error('cleanup failed');
				}
			}
		]
	},
	async bundle(bundle) {
		shouldFailRendering = true;
		await assert.rejects(bundle.generate({ format: 'es' }), {
			code: 'PLUGIN_ERROR',
			hook: 'renderChunk',
			message: '[plugin primary] rendering failed',
			plugin: 'primary',
			pluginCode: 'PRIMARY_FAILURE'
		});
		await bundle.close();
		assert.equal(cleanupCalls, 1);
		assert.equal(cleanupError.message, '[plugin primary] rendering failed');
	}
});
