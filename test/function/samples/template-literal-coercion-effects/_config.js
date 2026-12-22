module.exports = defineTest({
	description: 'retains effects from converting untagged template substitutions to strings',
	options: {
		treeshake: 'safest'
	}
});
