const assert = require('node:assert/strict');

module.exports = defineTest({
	description: 'keeps throwing Symbol coercion with the object form of the safest preset',
	options: { treeshake: { preset: 'safest' } },
	runtimeError(error) {
		assert.equal(error.name, 'TypeError');
		assert.match(error.message, /Cannot convert a Symbol value to a string/);
	}
});
