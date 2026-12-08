const assert = require('node:assert');

module.exports = defineTest({
	description: 'splits --globals pairs at the last colon so module ids may contain colons',
	spawnArgs: [
		'main.js',
		'--format',
		'iife',
		'--globals',
		'virtual:mathematics:Math,https://example.com/promises.js:Promise'
	],
	execute: true,
	stderr(stderr) {
		assert.ok(!stderr.includes('(!)'));
	}
});
