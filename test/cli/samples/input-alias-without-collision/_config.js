const assert = require('node:assert');

module.exports = defineTest({
	description: 'keeps the alias of unnamed inputs that do not collide with another input',
	spawnArgs: ['a=a/main.js', 'b/main.js', 'x=x.js', '-f', 'es'],
	result(code) {
		assert.equal(
			code,
			'\n' +
				"//→ a.js:\nconsole.log('a/main.js');\n\n" +
				"//→ main.js:\nconsole.log('b/main.js');\n\n" +
				"//→ x.js:\nconsole.log('x.js');\n"
		);
	}
});
