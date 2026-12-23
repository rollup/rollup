module.exports = defineTest({
	description: 'includes side effects of modules that provide a used export via "export *"',
	options: {
		plugins: [
			{
				name: 'ignore-side-effects',
				transform(_code, id) {
					return { moduleSideEffects: id.endsWith('effect.js') };
				}
			}
		]
	}
});
