const assert = require('node:assert');

module.exports = defineTest({
	description:
		'lets the file name alias of a later input take precedence over a generated alias suffix',
	spawnArgs: ['-i', 'x=x.js', '-i', 'a/main.js', '-i', 'b/main.js', '-i', 'a/main2.js', '-f', 'es'],
	result(code) {
		assert.equal(
			code,
			'\n' +
				"//→ x.js:\nconsole.log('x.js');\n\n" +
				"//→ main.js:\nconsole.log('a/main.js');\n\n" +
				"//→ main3.js:\nconsole.log('b/main.js');\n\n" +
				"//→ main2.js:\nconsole.log('a/main2.js');\n"
		);
	}
});
