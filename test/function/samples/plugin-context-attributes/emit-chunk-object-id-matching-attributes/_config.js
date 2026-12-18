const assert = require('node:assert/strict');
const path = require('node:path');

const ID_EMITTED = path.join(__dirname, 'emitted.js');

module.exports = defineTest({
	description: 'resolves an emitted chunk given as object id with matching explicit attributes',
	options: {
		plugins: [
			{
				name: 'test',
				buildStart() {
					this.emitFile({
						attributes: { type: 'custom' },
						id: { attributes: { type: 'custom' }, rawId: ID_EMITTED },
						type: 'chunk'
					});
				},
				generateBundle(_options, bundle) {
					const emittedChunk = Object.values(bundle).find(
						file => file.type === 'chunk' && file.facadeModuleRawId === ID_EMITTED
					);
					assert.ok(emittedChunk);
					assert.equal(emittedChunk.name, 'emitted');
					assert.deepEqual(emittedChunk.facadeModuleAttributes, { type: 'custom' });
				}
			}
		]
	}
});
