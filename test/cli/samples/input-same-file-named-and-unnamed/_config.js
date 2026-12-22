const assert = require('node:assert');

module.exports = defineTest({
	description: 'does not duplicate a file that is given both with and without a name',
	spawnArgs: ['x=x.js', 'x.js', '-f', 'es'],
	result(code) {
		assert.equal(code, "console.log('x.js');\n");
	}
});
