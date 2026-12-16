const assert = require('node:assert/strict');
const path = require('node:path');

const ID_ENTRY = path.join(__dirname, 'entry.js');
const ID_ENTRY_WITH_ATTRIBUTES = `${ID_ENTRY}?attributes=${encodeURIComponent('{"type":"custom"}')}`;

module.exports = defineTest({
	description: 'normalizes a composite id returned from resolveId for an entry point',
	options: {
		input: 'entry-alias',
		plugins: [
			{
				name: 'test',
				resolveId(source, _importer, { isEntry }) {
					if (source === 'entry-alias') {
						assert.equal(isEntry, true);
						return ID_ENTRY_WITH_ATTRIBUTES;
					}
				},
				load(id, { attributes, rawId }) {
					if (rawId === ID_ENTRY) {
						assert.equal(id, ID_ENTRY_WITH_ATTRIBUTES);
						assert.deepEqual(attributes, { type: 'custom' });
					}
				},
				buildEnd() {
					const moduleInfo = this.getModuleInfo(ID_ENTRY_WITH_ATTRIBUTES);
					assert.equal(moduleInfo.id, ID_ENTRY_WITH_ATTRIBUTES);
					assert.equal(moduleInfo.rawId, ID_ENTRY);
					assert.deepEqual(moduleInfo.attributes, { type: 'custom' });
				}
			}
		]
	},
	exports(exports) {
		assert.equal(exports.value, 'entry');
	}
});
