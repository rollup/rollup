const assert = require('node:assert');
const { readFileSync, unlinkSync } = require('node:fs');

module.exports = defineTest({
	description: 'handles space-separated --file - on CLI without crashing',
	spawnArgs: ['main.js', '--format', 'es', '--file', '-'],
	test() {
		try {
			assert.equal(readFileSync('-', 'utf8').trim(), "console.log('PASS');");
		} finally {
			unlinkSync('-');
		}
	}
});
