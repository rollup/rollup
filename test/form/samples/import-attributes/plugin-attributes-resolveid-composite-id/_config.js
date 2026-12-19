const assert = require('node:assert/strict');

const compositeId = (rawId, attributes) =>
	`${rawId}?attributes=${encodeURIComponent(JSON.stringify(attributes))}`;

module.exports = defineTest({
	description:
		'passes raw id and encoded attributes to external for composite ids returned from resolveId',
	options: {
		external(id, _importer, isResolved, { attributes }) {
			if (isResolved) {
				assert.equal(id, 'external-composite');
				assert.deepEqual(attributes, { type: 'resolved' });
				return true;
			}
			return false;
		},
		plugins: [
			{
				name: 'test',
				resolveId(source) {
					if (source === 'external-composite') {
						return compositeId(source, { type: 'resolved' });
					}
				}
			}
		]
	}
});
