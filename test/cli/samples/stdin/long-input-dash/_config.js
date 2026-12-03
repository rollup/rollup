module.exports = defineTest({
	description: 'stdin input with space-separated --input - on CLI',
	spawnScript: 'wrapper.js',
	spawnArgs: ['--format', 'es', '--input', '-']
});
