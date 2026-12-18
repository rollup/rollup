const assert = require('node:assert/strict');
const path = require('node:path');

const ID_EMITTED = path.join(__dirname, 'emitted');
const ID_EMITTED_WITH_ATTRIBUTES = `${ID_EMITTED}?attributes=${encodeURIComponent('{"type":"custom"}')}`;

module.exports = defineTest({
	description: 'resolves an emitted chunk given as { rawId, attributes } object with a raw id name',
	options: {
		plugins: [
			{
				name: 'test',
				buildStart() {
					this.emitFile({
						id: { attributes: { type: 'custom' }, rawId: ID_EMITTED },
						type: 'chunk'
					});
					assert.throws(
						() =>
							this.emitFile({
								attributes: { type: 'other' },
								id: { attributes: { type: 'custom' }, rawId: ID_EMITTED },
								type: 'chunk'
							}),
						{
							code: 'CONFLICTING_MODULE_ATTRIBUTES',
							message:
								'Cannot use the import attributes {"type":"other"} for "emitted" as its module id already encodes the import attributes {"type":"custom"}.'
						}
					);
				},
				load(id, { attributes, rawId }) {
					if (rawId === ID_EMITTED) {
						assert.equal(id, ID_EMITTED_WITH_ATTRIBUTES);
						assert.deepEqual(attributes, { type: 'custom' });
						return 'export const emitted = "emitted";';
					}
				},
				generateBundle(_options, bundle) {
					const emittedChunk =
						bundle[Object.keys(bundle).find(fileName => fileName.startsWith('emitted-'))];
					assert.equal(emittedChunk.name, 'emitted');
				}
			}
		]
	}
});
