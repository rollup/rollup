const assert = require('node:assert/strict');

const ID_DATA = './data.js';
const ID_DATA_WITH_ATTRIBUTES = `${ID_DATA}?attributes=${encodeURIComponent('{"type":"custom"}')}`;

module.exports = defineTest({
	description:
		'keeps relative composite ids returned from resolveDynamicImport relative when external',
	options: {
		external: id => id === ID_DATA,
		plugins: [
			{
				name: 'test',
				resolveDynamicImport(specifier) {
					if (specifier === ID_DATA) {
						return ID_DATA_WITH_ATTRIBUTES;
					}
				},
				buildEnd() {
					const moduleInfo = this.getModuleInfo(ID_DATA_WITH_ATTRIBUTES);
					assert.equal(moduleInfo.id, ID_DATA_WITH_ATTRIBUTES);
					assert.equal(moduleInfo.rawId, ID_DATA);
					assert.deepEqual(moduleInfo.attributes, { type: 'custom' });
					assert.equal(moduleInfo.isExternal, true);
				}
			}
		]
	},
	code(code) {
		assert.ok(code.includes(`import('${ID_DATA}'`), code);
	}
});
