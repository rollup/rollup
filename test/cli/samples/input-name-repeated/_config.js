const assert = require('node:assert');

module.exports = defineTest({
	description: 'uses the last file when the same input name is given twice',
	spawnArgs: ['x=x.js', 'x=a/main.js', '-f', 'es'],
	result(code) {
		assert.equal(code, "console.log('a/main.js');\n");
	}
});
