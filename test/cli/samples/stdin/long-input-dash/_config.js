module.exports = defineTest({
	description: 'reads stdin input when a bare dash is passed to "--input" with a space',
	spawnScript: 'wrapper.js',
	spawnArgs: ['--format', 'es', '--input', '-']
});
