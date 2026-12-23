module.exports = defineTest({
	description:
		'includes side effects of re-exporters when the export is used via a namespace import',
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
