const assert = require('node:assert/strict');

module.exports = defineTest({
	description: 'discards a previous AST when a transform returns a string',
	options: {
		plugins: [
			{
				transform(code) {
					return { ast: this.parse(code), code, map: null };
				}
			},
			{
				transform(code) {
					return code.replace('initial', 'changed');
				}
			}
		]
	},
	exports(exports) {
		assert.deepEqual(exports, { changed: 42 });
	}
});
