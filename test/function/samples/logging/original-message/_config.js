const assert = require('node:assert/strict');
const logs = [];

module.exports = defineTest({
	description: 'preserves original messages through prefixes and log forwarding',
	options: {
		logLevel: 'debug',
		onLog(level, log) {
			logs.push([level, log.message, log.originalMessage]);
			assert.ok(Object.keys(log).includes('originalMessage'));
			assert.equal(JSON.parse(JSON.stringify(log)).originalMessage, log.originalMessage);
			if (log.stack) {
				assert.equal(log.stack.split('\n')[0], 'Error: [plugin test] debug');
			}
		},
		plugins: [
			{
				name: 'test',
				buildStart() {
					this.warn('warning');
					this.info('');
					const error = new Error('debug');
					error.stack = 'Error: debug\n    at original';
					this.debug(error);
					this.warn({ message: 'already formatted', originalMessage: 'raw' });
					this.warn({ message: 'empty original', originalMessage: '' });
					this.info('forwarded');
				},
				onLog(level, log) {
					if (level === 'info' && log.message === '[plugin test] forwarded') {
						assert.equal(log.originalMessage, 'forwarded');
						this.debug(log);
						this.warn({ ...log });
						return false;
					}
				},
				transform() {
					this.warn('at position', 0);
				}
			}
		]
	},
	after() {
		assert.deepEqual(logs, [
			['warn', '[plugin test] warning', 'warning'],
			['info', '[plugin test] ', ''],
			['debug', '[plugin test] debug', 'debug'],
			['warn', '[plugin test] already formatted', 'raw'],
			['warn', '[plugin test] empty original', ''],
			['debug', '[plugin test] forwarded', 'forwarded'],
			['warn', '[plugin test] forwarded', 'forwarded'],
			['warn', '[plugin test] main.js (1:0): at position', 'at position']
		]);
	}
});
