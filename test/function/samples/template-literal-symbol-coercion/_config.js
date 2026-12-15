const assert = require('node:assert/strict');

module.exports = defineTest({
	description: 'keeps template literal string coercion so that interpolating a Symbol throws',
	options: { treeshake: 'safest' },
	runtimeError(error) {
		assert.equal(error.name, 'TypeError');
		assert.match(error.message, /Cannot convert a Symbol value to a string/);
	}
});
