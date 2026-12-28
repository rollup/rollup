module.exports = defineTest({
	description: 'tracks return values in try/finally blocks when try deoptimization is disabled',
	options: { treeshake: { tryCatchDeoptimization: false } }
});
