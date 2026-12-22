const assert = require('node:assert');

module.exports = defineTest({
	description:
		'keeps all unnamed inputs with the same alias when passed via --input next to named inputs',
	spawnArgs: ['-i', 'x=x.js', '-i', 'a/main.js', '-i', 'b/main.js', '-f', 'es'],
	result(code) {
		assert.equal(
			code,
			'\n' +
				"//→ x.js:\nconsole.log('x.js');\n\n" +
				"//→ main.js:\nconsole.log('a/main.js');\n\n" +
				"//→ main2.js:\nconsole.log('b/main.js');\n"
		);
	}
});
