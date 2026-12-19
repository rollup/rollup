const assert = require('node:assert/strict');

const ID_ENTRY = 'virtual-entry';
const ID_ENTRY_WITH_ATTRIBUTES = `${ID_ENTRY}?attributes=${encodeURIComponent('{"type":"custom"}')}`;

module.exports = defineTest({
	description: 'uses the raw id for default chunk names of entries with attributes',
	options: {
		input: 'entry-alias',
		plugins: [
			{
				name: 'test',
				resolveId(source) {
					if (source === 'entry-alias') {
						return ID_ENTRY_WITH_ATTRIBUTES;
					}
				},
				load(_id, { rawId }) {
					if (rawId === ID_ENTRY) {
						return 'export const value = "entry";';
					}
				},
				generateBundle(_options, bundle) {
					const entryChunk = Object.values(bundle).find(
						file => file.type === 'chunk' && file.facadeModuleRawId === ID_ENTRY
					);
					assert.ok(entryChunk);
					assert.equal(entryChunk.name, ID_ENTRY);
				}
			}
		]
	},
	exports(exports) {
		assert.equal(exports.value, 'entry');
	}
});
