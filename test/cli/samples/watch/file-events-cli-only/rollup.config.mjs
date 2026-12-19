import assert from 'node:assert/strict';

export default {
	input: 'main.js',
	output: { file: '_actual.js', format: 'es' },
	plugins: [
		{
			name: 'check-watch-options',
			options({ watch }) {
				assert.ok(
					!Object.hasOwn(watch, 'logFileEvents'),
					'CLI file-event logging leaked into watcher options'
				);
				assert.equal(watch.buildDelay, 20);
			}
		}
	],
	watch: { buildDelay: 10 }
};
