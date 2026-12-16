const assert = require('node:assert');
const { unlinkSync } = require('node:fs');
const path = require('node:path');
const { writeAndRetry, writeAndSync } = require('../../../../testHelpers');

const mainFile = path.join(__dirname, 'main.js');
let stopUpdate;

module.exports = defineTest({
	description: 'keeps file change logs visible when rebuilding in watch mode',
	spawnScript: 'wrapper.js',
	spawnArgs: [
		'--watch',
		'--watch.logFileEvents',
		'main.js',
		'--format',
		'es',
		'--file',
		'_actual.js'
	],
	before() {
		writeAndSync(mainFile, 'export default 1;');
	},
	after() {
		stopUpdate?.();
		unlinkSync(mainFile);
	},
	abortOnStderr(data) {
		if (!data.includes('waiting for changes')) return false;
		if (stopUpdate) return true;
		stopUpdate = writeAndRetry(mainFile, 'export default 2;');
		return false;
	},
	stderr(stderr) {
		const [initialBuild, rebuild] = stderr.split('waiting for changes');
		assert.ok(!stderr.includes('\u001Bc'));
		assert.doesNotMatch(initialBuild, /update: main\.js/);
		assert.match(rebuild, /\] update: main\.js\nbundles main\.js/);
	}
});
