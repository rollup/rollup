const assert = require('node:assert/strict');
const path = require('node:path');

const ID_FIRST = path.join(__dirname, 'first.js');
const ID_DATA = path.join(__dirname, 'data.js');
const ID_DATA_WITH_ATTRIBUTES = `${ID_DATA}?attributes=${encodeURIComponent('{"type":"custom"}')}`;

module.exports = defineTest({
	description: 'reuses a resolved import in resolveId without encoding attributes twice',
	options: {
		plugins: [
			{
				name: 'test',
				async resolveId(source) {
					if (source === 'reused-data') {
						const {
							importedIdResolutions: [resolution]
						} = await this.load({ id: ID_FIRST, resolveDependencies: true });
						return resolution;
					}
				},
				load(id, { attributes, rawId }) {
					if (rawId === ID_DATA) {
						assert.equal(id, ID_DATA_WITH_ATTRIBUTES);
						assert.equal(rawId, ID_DATA);
						assert.deepEqual(attributes, { type: 'custom' });
					}
				},
				buildEnd() {
					const moduleInfo = this.getModuleInfo(ID_DATA_WITH_ATTRIBUTES);
					assert.equal(moduleInfo.id, ID_DATA_WITH_ATTRIBUTES);
					assert.equal(moduleInfo.rawId, ID_DATA);
					assert.deepEqual(moduleInfo.attributes, { type: 'custom' });
					assert.deepEqual(
						[...this.getModuleIds()].filter(id => id.includes('data.js')),
						[ID_DATA_WITH_ATTRIBUTES]
					);
				}
			}
		]
	}
});
