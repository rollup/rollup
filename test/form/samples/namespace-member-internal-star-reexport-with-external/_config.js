module.exports = defineTest({
	description:
		'folds internal star reexports when the same namespace also reexports an external star',
	options: {
		external: ['external'],
		treeshake: { moduleSideEffects: false }
	}
});
