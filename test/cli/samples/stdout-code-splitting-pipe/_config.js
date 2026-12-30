const assert = require('node:assert/strict');

module.exports = defineTest({
	description: 'does not color file names when piping multiple files to another process',
	skipIfWindows: true,
	command: 'rollup -i main1.js -i main2.js -f es | cat',
	env: { FORCE_COLOR: undefined, NO_COLOR: undefined },
	result(code) {
		assert.equal(
			code,
			'\n' +
				'//→ main1.js:\n' +
				"console.log('main1');\n" +
				'\n' +
				'//→ main2.js:\n' +
				"console.log('main2');\n"
		);
	}
});
