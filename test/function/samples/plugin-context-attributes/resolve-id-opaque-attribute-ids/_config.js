const assert = require('node:assert/strict');

const opaqueIds = [
	`opaque-non-string?attributes=${encodeURIComponent('{"n":1}')}`,
	`opaque-unsorted?attributes=${encodeURIComponent('{"b":"x","a":"y"}')}`,
	`opaque-array?attributes=${encodeURIComponent('["type"]')}`,
	`opaque-non-terminal?attributes=${encodeURIComponent('{"type":"custom"}')}&foo=bar`,
	`opaque-empty?attributes=${encodeURIComponent('{}')}`,
	'opaque-null?attributes=null',
	'opaque-malformed?attributes=%7B',
	'opaque-bad-encoding?attributes=%'
];
const opaqueDynamicId = 'opaque-dynamic?attributes=%7B';
const opaqueIdBySource = new Map(opaqueIds.map((id, index) => [`opaque-${index}`, id]));
const expectedLoadedIds = [...opaqueIds, opaqueDynamicId];
const loadedIds = new Set();

module.exports = defineTest({
	description:
		'treats non-canonical, non-string or unparsable attribute suffixes in resolved ids as opaque',
	options: {
		plugins: [
			{
				name: 'test',
				buildStart() {
					loadedIds.clear();
				},
				resolveId(source) {
					return opaqueIdBySource.get(source);
				},
				resolveDynamicImport(specifier) {
					if (specifier === 'opaque-dynamic') {
						return opaqueDynamicId;
					}
				},
				load(id, { attributes, rawId }) {
					if (expectedLoadedIds.includes(rawId)) {
						assert.equal(id, rawId);
						assert.deepEqual(attributes, {});
						loadedIds.add(rawId);
						return 'export default "opaque";';
					}
				},
				buildEnd() {
					assert.deepEqual([...loadedIds].sort(), [...expectedLoadedIds].sort());
				}
			}
		]
	},
	async exports(exports) {
		assert.equal(await exports.loadOpaqueDynamic(), 'opaque');
	}
});
