const assert = require('node:assert/strict');

module.exports = defineTest({
	description: 'maps a bundled entry that only imports and re-exports externals',
	options: {
		external: ['external', 'side-effect'],
		output: {
			globals: { external: 'external', 'side-effect': 'sideEffect' },
			name: 'bundle'
		}
	},
	test(code, map) {
		assert.deepEqual(map.sources, ['../main.js']);
		assert.ok(map.scopes);
		assert.equal(map.scopes.length, 1);
		assert.ok(map.scopes[0]);
	}
});
