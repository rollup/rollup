module.exports = defineTest({
	description: 'does not move imports of an already evaluated dependency past a later import',
	options: {
		input: ['first.js', 'main.js']
	},
	context: { effects: [] }
});
