module.exports = defineTest({
	description: 'includes side effects of re-exporters of nested namespaces',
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
