const assert = require('node:assert/strict');
const path = require('node:path');

const virtualModuleId = '\0virtual:module';
const otherVirtualModuleId = '\0virtual:other';
const loadedIds = [];
const transformedIds = [];
const emptyFilterIds = [];
const resolvedSpecifiers = [];

const sortedRelativeIds = ids =>
	ids.map(id => path.relative(__dirname, id).split(path.sep).join('/')).sort();

module.exports = defineTest({
	description:
		'does not match virtual modules in the id filter of resolveId, load and transform hooks',
	exports(exports) {
		assert.equal(exports, 42);
		assert.deepEqual(sortedRelativeIds(loadedIds), ['main.js', 'regular.js']);
		assert.deepEqual(sortedRelativeIds(transformedIds), ['main.js', 'regular.js']);
		assert.deepEqual(sortedRelativeIds(emptyFilterIds), ['main.js', 'regular.js']);
		assert.deepEqual(resolvedSpecifiers, ['virtual:module']);
	},
	options: {
		plugins: [
			{
				load: {
					filter: { id: { exclude: '**/excluded.js' } },
					handler(id) {
						loadedIds.push(id);
					}
				},
				name: 'collect-loaded-ids',
				resolveId: {
					filter: { id: /\0|^virtual:/ },
					handler(source) {
						resolvedSpecifiers.push(source);
					}
				}
			},
			{
				name: 'collect-ids-matched-by-an-empty-filter',
				transform: {
					filter: { id: {} },
					handler(code, id) {
						emptyFilterIds.push(id);
					}
				}
			},
			{
				name: 'collect-transformed-ids',
				transform: {
					filter: { id: /\0|\.js$/ },
					handler(code, id) {
						transformedIds.push(id);
					}
				}
			},
			{
				load(id) {
					if (id === virtualModuleId) {
						return 'export const value = 42;';
					}
					if (id === otherVirtualModuleId) {
						return 'export const otherValue = 43;';
					}
					return null;
				},
				name: 'virtual-module',
				resolveId(source) {
					if (source === 'virtual:module') {
						return virtualModuleId;
					}
					if (source === otherVirtualModuleId) {
						return otherVirtualModuleId;
					}
				}
			}
		]
	}
});
