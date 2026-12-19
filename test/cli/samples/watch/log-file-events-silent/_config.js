const assert = require('node:assert/strict');
const { readFileSync, rmSync } = require('node:fs');
const path = require('node:path');
const { writeAndRetry, writeAndSync } = require('../../../../testHelpers');

const mainFile = path.join(__dirname, 'main.js');
const buildMarker = 'test bundle written: ';
let pendingStderr;
let stopWriting;

module.exports = defineTest({
	description: 'does not log watched file events in silent mode',
	spawnArgs: ['--config', '--watch', '--watch.logFileEvents', '--silent'],
	before() {
		pendingStderr = '';
		stopWriting = undefined;
		writeAndSync(mainFile, 'export const value = 1;');
	},
	after() {
		stopWriting?.();
		rmSync(mainFile, { force: true });
	},
	abortOnStderr(data) {
		const lines = (pendingStderr + data).split('\n');
		pendingStderr = lines.pop();
		for (const line of lines) {
			if (!line.startsWith(buildMarker)) continue;
			const code = JSON.parse(line.slice(buildMarker.length));
			if (stopWriting) {
				if (code.includes('const value = 2;')) return true;
			} else {
				stopWriting = writeAndRetry(mainFile, 'export const value = 2;');
			}
		}
		return false;
	},
	stderr(stderr) {
		assert.doesNotMatch(stderr, /\] (?:create|update|delete):/);
		assert.match(readFileSync('_actual.js', 'utf8'), /const value = 2;/);
	}
});
