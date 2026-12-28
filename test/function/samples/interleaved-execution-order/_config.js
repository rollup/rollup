const assert = require('node:assert/strict');
const effects = [];

module.exports = defineTest({
	description: 'keeps an entry-specific side effect between shared side effects',
	options: {
		input: ['main.js', 'other.js']
	},
	context: { effects },
	exports() {
		assert.deepEqual(effects, ['a', 'b', 'c']);
	}
});
