const assert = require('node:assert/strict');

module.exports = defineTest({
	description:
		'tracks multi-return call chains with an escaped parameter at the leaf without exponential overhead',
	env: { NODE_OPTIONS: '--max-old-space-size=256' },
	spawnArgs: ['main.js', '--format', 'cjs', '--silent'],
	stderr(errorOutput) {
		assert.equal(errorOutput, '');
		return true;
	},
	after(error) {
		assert.equal(error, undefined);
	}
});
