const assert = require('node:assert/strict');
const path = require('node:path');

const rawId = path.join(__dirname, 'data.json');
const id = `${rawId}?attributes=${encodeURIComponent(JSON.stringify({ type: 'json' }))}`;

let loadCalls = 0;
let transformCalls = 0;

module.exports = defineTest({
	description:
		'matches load and transform hook filters against the raw id without encoded import attributes',
	exports(exports) {
		assert.equal(loadCalls, 1);
		assert.equal(transformCalls, 1);
		assert.equal(exports, 42);
	},
	options: {
		plugins: [
			{
				load: {
					filter: { id: /attributes=/ },
					handler() {
						assert.fail('The load filter must not match the attribute-encoded id.');
					}
				},
				name: 'encoded-id-only',
				transform: {
					filter: { id: /\?attributes=/ },
					handler() {
						assert.fail('The transform filter must not match the attribute-encoded id.');
					}
				}
			},
			{
				load: {
					filter: { id: '**/data.json' },
					handler(loadedId, { attributes, rawId: loadedRawId }) {
						assert.equal(loadedId, id);
						assert.equal(loadedRawId, rawId);
						assert.deepEqual(attributes, { type: 'json' });
						loadCalls++;
						return 'export default { value: 42 };';
					}
				},
				name: 'raw-id',
				transform: {
					filter: { id: /\.json$/ },
					handler(code, transformedId, { rawId: transformedRawId }) {
						assert.equal(transformedId, id);
						assert.equal(transformedRawId, rawId);
						transformCalls++;
						return null;
					}
				}
			}
		]
	}
});
