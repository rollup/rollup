const assert = require('node:assert/strict');

module.exports = defineTest({
	description: 'does not pass CLI-only file event logging to the watcher options',
	spawnArgs: ['--config', '--watch', '--watch.logFileEvents', '--watch.buildDelay', '20'],
	abortOnStderr(data) {
		return data.includes('waiting for changes');
	},
	stderr(stderr) {
		assert.doesNotMatch(stderr, /CLI file-event logging leaked into watcher options/);
		assert.match(stderr, /created _actual\.js/);
	}
});
