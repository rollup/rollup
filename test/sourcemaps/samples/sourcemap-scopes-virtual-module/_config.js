const assert = require('node:assert/strict');
const { decodeScopes, getContainingChain } = require('../../decodedScopes.js');

module.exports = defineTest({
	description: 'does not cover the code of virtual modules with generated ranges',
	formats: ['es'],
	options: {
		plugins: [
			{
				name: 'virtual-module',
				resolveId(id) {
					return id === '\0virtual:helper' ? id : null;
				},
				load(id) {
					if (id === '\0virtual:helper') {
						return "console.log('virtual helper');\n";
					}
				}
			}
		],
		output: { sourcemapScopes: true }
	},
	test(code, map) {
		const { generatedRanges } = decodeScopes(map);
		const virtualLine = code.split('\n').findIndex(line => line.includes('virtual helper'));
		assert.ok(virtualLine >= 0);
		assert.deepEqual(getContainingChain(generatedRanges, { column: 0, line: virtualLine }), []);
		assert.ok(
			!map.sources.some(source => source.includes('virtual')),
			'expected the virtual module to be excluded from the sources'
		);
	}
});
