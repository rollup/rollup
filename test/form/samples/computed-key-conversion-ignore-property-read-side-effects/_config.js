module.exports = defineTest({
	description:
		'removes unused classes and objects with computed keys if treeshake.propertyReadSideEffects is false',
	options: {
		treeshake: {
			propertyReadSideEffects: false
		}
	}
});
