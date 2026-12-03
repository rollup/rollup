module.exports = defineTest({
	description: 'treats "-" as stdin input after a long boolean flag',
	spawnScript: 'wrapper.js',
	spawnArgs: ['--format', 'es', '--silent', '-']
});
