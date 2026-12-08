module.exports = defineTest({
	description:
		'folds internal star reexports when the same namespace also reexports an external star',
	expectedWarnings: ['UNUSED_EXTERNAL_IMPORT'],
	options: {
		external: ['external'],
		treeshake: { moduleSideEffects: false }
	}
});
