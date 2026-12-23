const assert = require('node:assert');

module.exports = defineTest({
	description: 'keeps an empty statement when an if statement that is a loop body is removed',
	exports({ log }) {
		assert.deepStrictEqual(log, [
			'for-of',
			'for-in',
			'for',
			'while',
			'do-while',
			'removed else',
			'a',
			'b',
			'included else',
			'label'
		]);
	}
});
