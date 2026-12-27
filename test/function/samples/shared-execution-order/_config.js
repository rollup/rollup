module.exports = defineTest({
	description: 'respects the order of shared side effects in the second entry',
	options: {
		input: ['first.js', 'main.js']
	},
	context: { effects: [] }
});
