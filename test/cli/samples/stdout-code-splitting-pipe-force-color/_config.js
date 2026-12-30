const assert = require('node:assert/strict');

const COLOR = '\u001B[36m\u001B[1m';
const STANDARD = '\u001B[22m\u001B[39m';

module.exports = defineTest({
	description: 'colors file names when piping multiple files if FORCE_COLOR is set',
	spawnArgs: ['-i', 'main1.js', '-i', 'main2.js', '-f', 'es'],
	env: { FORCE_COLOR: '1', NO_COLOR: undefined },
	result(code) {
		assert.equal(
			code,
			'\n' +
				`${COLOR}//→ main1.js:${STANDARD}\n` +
				"console.log('main1');\n" +
				'\n' +
				`${COLOR}//→ main2.js:${STANDARD}\n` +
				"console.log('main2');\n"
		);
	}
});
