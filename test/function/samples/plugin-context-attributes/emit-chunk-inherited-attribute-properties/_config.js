const assert = require('node:assert/strict');
const path = require('node:path');

const ID_EMITTED = path.join(__dirname, 'emitted.js');

module.exports = defineTest({
	description: 'ignores inherited properties when validating emitted chunk attributes',
	options: {
		plugins: [
			{
				name: 'test',
				buildStart() {
					this.emitFile({
						id: {
							attributes: Object.assign(Object.create({ inherited: 42 }), { type: 'custom' }),
							rawId: ID_EMITTED
						},
						type: 'chunk'
					});
				},
				generateBundle(_options, bundle) {
					const emittedChunk = Object.values(bundle).find(
						file => file.type === 'chunk' && file.facadeModuleRawId === ID_EMITTED
					);
					assert.ok(emittedChunk);
					assert.deepEqual(emittedChunk.facadeModuleAttributes, { type: 'custom' });
				}
			}
		]
	}
});
