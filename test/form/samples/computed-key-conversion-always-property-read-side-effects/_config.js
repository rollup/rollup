module.exports = defineTest({
	description:
		'retains unused classes and objects with unknown computed keys if treeshake.propertyReadSideEffects is always',
	options: {
		treeshake: {
			propertyReadSideEffects: 'always'
		}
	}
});
