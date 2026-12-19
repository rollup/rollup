const assert = require('node:assert');

module.exports = defineTest({
	description: 'combines values of repeated --external and --globals flags',
	spawnArgs: [
		'main.js',
		'--format',
		'iife',
		'--globals',
		'mathematics:Math',
		'--globals',
		'promises:Promise',
		'--external',
		'mathematics',
		'--external',
		'promises'
	],
	execute: true,
	stderr(stderr) {
		assert.ok(!stderr.includes('(!)'));
	}
});
