const assert = require('node:assert/strict');

module.exports = defineTest({
	description: 'uses the raw id for default chunk names of dynamic imports with attributes',
	options: {
		plugins: [
			{
				name: 'test',
				resolveId(source, _importer, { attributes }) {
					if (source === 'virtual-data') {
						return { attributes, id: source };
					}
				},
				load(_id, { rawId }) {
					if (rawId === 'virtual-data') {
						return 'export default "data";';
					}
				},
				generateBundle(_options, bundle) {
					const dynamicChunk = Object.values(bundle).find(
						file => file.type === 'chunk' && file.facadeModuleRawId === 'virtual-data'
					);
					assert.equal(dynamicChunk.name, 'virtual-data');
				}
			}
		]
	},
	exports: async ({ load }) => {
		assert.equal((await load()).default, 'data');
	}
});
