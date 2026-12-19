const assert = require('node:assert/strict');
const path = require('node:path');

const ID_FIRST = path.join(__dirname, 'first.js');
const ID_DATA = path.join(__dirname, 'data.js');
const ENCODED_CUSTOM_ATTRIBUTES = encodeURIComponent('{"type":"custom"}');
const ID_DATA_WITH_ATTRIBUTES = `${ID_DATA}?attributes=${ENCODED_CUSTOM_ATTRIBUTES}`;
const ID_DATA_PROXY = `${ID_DATA}?proxy`;
const ID_DATA_PROXY_WITH_ATTRIBUTES = `${ID_DATA_PROXY}&attributes=${ENCODED_CUSTOM_ATTRIBUTES}`;

module.exports = defineTest({
	description:
		'normalizes composite ids returned from resolveId as strings, objects, old workarounds and this.resolve',
	options: {
		plugins: [
			{
				name: 'test',
				async resolveId(source, importer, { attributes }) {
					switch (source) {
						case 'forward-this-resolve': {
							return this.resolve('./data.js', importer, { attributes });
						}
						case 'forward-composite-string': {
							return (await loadDataResolution(this)).id;
						}
						case 'forward-composite-object': {
							return { id: (await loadDataResolution(this)).id };
						}
						case 'forward-raw-id-workaround': {
							const resolution = await loadDataResolution(this);
							return { ...resolution, id: resolution.rawId };
						}
						case 'forward-stale-raw-id': {
							const resolution = await loadDataResolution(this);
							return { ...resolution, id: ID_DATA_PROXY };
						}
					}
				},
				load(id, { attributes, rawId }) {
					if (rawId === ID_DATA) {
						assert.equal(id, ID_DATA_WITH_ATTRIBUTES);
						assert.deepEqual(attributes, { type: 'custom' });
					} else if (rawId === ID_DATA_PROXY) {
						assert.equal(id, ID_DATA_PROXY_WITH_ATTRIBUTES);
						assert.deepEqual(attributes, { type: 'custom' });
						return 'export default "proxied data";';
					}
				},
				buildEnd() {
					assert.deepEqual(
						[...this.getModuleIds()].filter(id => id.includes('data.js')).sort(),
						[ID_DATA_WITH_ATTRIBUTES, ID_DATA_PROXY_WITH_ATTRIBUTES].sort()
					);
				}
			}
		]
	}
});

async function loadDataResolution(context) {
	const {
		importedIdResolutions: [resolution]
	} = await context.load({ id: ID_FIRST, resolveDependencies: true });
	return resolution;
}
