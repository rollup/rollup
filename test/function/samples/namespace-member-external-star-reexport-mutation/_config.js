module.exports = defineTest({
	description: 'deoptimizes arguments of member calls on external star reexport namespaces',
	options: {
		external: ['external']
	},
	context: {
		require() {
			return {
				mutate(state) {
					state.changed = true;
				},
				unknown: {
					deep(state) {
						state.changed = true;
					}
				}
			};
		}
	}
});
