module.exports = defineTest({
	description: 'keeps a bare dash a positional input when it follows a boolean flag',
	spawnArgs: ['--silent', '-', 'main.js', '--no-stdin', '--dir', '_actual']
});
