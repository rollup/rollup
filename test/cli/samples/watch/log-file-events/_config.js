const assert = require('node:assert/strict');
const { rmSync, unlinkSync } = require('node:fs');
const path = require('node:path');
const { writeAndRetry, writeAndSync } = require('../../../../testHelpers');

const mainFile = path.join(__dirname, 'main.js');
const watchedFile = path.join(__dirname, 'watched.txt');
const expectedChanges = ['update: main.js', 'delete: watched.txt', 'create: watched.txt'];
let phase;
let pendingStderr;
let sawChange;
let stopWriting;

module.exports = defineTest({
	description: 'keeps file change logs visible when rebuilding in watch mode',
	spawnScript: 'wrapper.js',
	spawnArgs: [
		'--config',
		'--watch',
		'--watch.logFileEvents',
		'main.js',
		'--format',
		'es',
		'--file',
		'_actual.js'
	],
	before() {
		phase = 0;
		pendingStderr = '';
		sawChange = false;
		stopWriting = undefined;
		writeAndSync(mainFile, 'export default 1;');
		writeAndSync(watchedFile, 'initial');
	},
	after() {
		stopWriting?.();
		rmSync(mainFile, { force: true });
		rmSync(watchedFile, { force: true });
	},
	abortOnStderr(data) {
		const lines = (pendingStderr + data).split('\n');
		pendingStderr = lines.pop();
		for (const line of lines) {
			if (phase > 0 && line.endsWith(`] ${expectedChanges[phase - 1]}`)) {
				sawChange = true;
				stopWriting?.();
			}
			if (!line.endsWith('waiting for changes...') || (phase > 0 && !sawChange)) continue;
			sawChange = false;
			switch (phase++) {
				case 0:
					stopWriting = writeAndRetry(mainFile, 'export default 2;');
					break;
				case 1:
					unlinkSync(watchedFile);
					break;
				case 2:
					stopWriting = writeAndRetry(watchedFile, 'recreated');
					break;
				default:
					return true;
			}
		}
		return false;
	},
	stderr(stderr) {
		const [initialBuild] = stderr.split('waiting for changes');
		assert.ok(!stderr.includes('\u001Bc'));
		assert.doesNotMatch(initialBuild, /\] (?:create|update|delete):/);
		assert.match(
			stderr,
			/\] update: main\.js\n[\s\S]*\] delete: watched\.txt\n[\s\S]*\] create: watched\.txt\n/
		);
	}
});
