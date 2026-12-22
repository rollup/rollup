const assert = require('node:assert');

module.exports = defineTest({
	description: 'gives unnamed inputs a different alias when a named input already uses it',
	spawnArgs: ['a/main.js', 'main=b/main.js', '-f', 'es'],
	result(code) {
		assert.equal(
			code,
			'\n' +
				"//→ main2.js:\nconsole.log('a/main.js');\n\n" +
				"//→ main.js:\nconsole.log('b/main.js');\n"
		);
	}
});
