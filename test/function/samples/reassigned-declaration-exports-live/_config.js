const assert = require('node:assert/strict');

module.exports = defineTest({
	description: 'keeps exports of reassigned function and class declarations live',
	options: { output: { exports: 'named' } },
	exports(exports) {
		exports.update();
		assert.equal(exports.namedFunction, 'function');
		assert.equal(exports.NamedClass, 'class');
		assert.equal(exports.default, 'default');
	}
});
