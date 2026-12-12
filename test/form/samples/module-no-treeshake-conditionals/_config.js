module.exports = defineTest({
	description: 'keeps conditional branches in a module with tree-shaking disabled',
	options: {
		plugins: [
			{
				transform(code) {
					return { code, moduleSideEffects: 'no-treeshake' };
				}
			}
		]
	}
});
