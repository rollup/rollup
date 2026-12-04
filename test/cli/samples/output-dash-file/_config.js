const assert = require('node:assert/strict');
const { readFileSync, rmSync } = require('node:fs');
const { resolve } = require('node:path');

const outputPath = resolve(__dirname, '-');

module.exports = defineTest({
	description: 'writes the bundle to a file named "-" when "--file" is passed a bare dash',
	spawnArgs: ['main.js', '--format', 'es', '--file', '-'],
	before() {
		rmSync(outputPath, { force: true });
	},
	test() {
		try {
			assert.equal(readFileSync(outputPath, 'utf8').trim(), "console.log('PASS');");
		} finally {
			rmSync(outputPath, { force: true });
		}
	}
});
