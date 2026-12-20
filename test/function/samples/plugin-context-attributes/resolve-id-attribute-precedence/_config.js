const assert = require('node:assert/strict');

const compositeId = (rawId, attributes) =>
	`${rawId}?attributes=${encodeURIComponent(JSON.stringify(attributes))}`;

module.exports = defineTest({
	description: 'applies resolved id attributes with the expected precedence over import attributes',
	options: {
		plugins: [
			{
				name: 'test',
				async buildStart() {
					const resolution = await this.resolve('override-attributes', undefined, {
						skipSelf: false
					});
					assert.equal(resolution.id, 'virtual-override');
					assert.deepEqual(resolution.attributes, { type: 'returned' });
				},
				resolveId(source) {
					switch (source) {
						case 'inherit-attributes': {
							return { id: 'virtual-inherit' };
						}
						case 'clear-attributes': {
							return { attributes: {}, id: 'virtual-clear' };
						}
						case 'set-attributes': {
							return { attributes: { type: 'custom' }, id: 'virtual-set' };
						}
						case 'override-attributes': {
							return compositeId('virtual-override', { type: 'returned' });
						}
						case 'same-attributes': {
							return {
								attributes: { type: 'custom' },
								id: compositeId('virtual-same', { type: 'custom' })
							};
						}
					}
				},
				load(_id, { attributes, rawId }) {
					switch (rawId) {
						case 'virtual-inherit': {
							assert.deepEqual(attributes, { type: 'custom' });
							return 'export default "inherited";';
						}
						case 'virtual-clear': {
							assert.deepEqual(attributes, {});
							return 'export default "cleared";';
						}
						case 'virtual-set': {
							assert.deepEqual(attributes, { type: 'custom' });
							return 'export default "set";';
						}
						case 'virtual-override': {
							assert.deepEqual(attributes, { type: 'returned' });
							return 'export default "overridden";';
						}
						case 'virtual-same': {
							assert.deepEqual(attributes, { type: 'custom' });
							return 'export default "same";';
						}
					}
				},
				buildEnd() {
					assert.deepEqual(
						[...this.getModuleIds()].filter(id => id.startsWith('virtual-')).sort(),
						[
							'virtual-clear',
							compositeId('virtual-inherit', { type: 'custom' }),
							compositeId('virtual-override', { type: 'returned' }),
							compositeId('virtual-same', { type: 'custom' }),
							compositeId('virtual-set', { type: 'custom' })
						].sort()
					);
				}
			}
		]
	}
});
