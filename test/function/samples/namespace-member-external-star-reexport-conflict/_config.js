module.exports = defineTest({
	description:
		'keeps namespace member access dynamic without warning when several external star reexports share a name',
	options: {
		external: ['first', 'second']
	},
	context: {
		require(id) {
			return { shared: id };
		}
	},
	warnings: []
});
