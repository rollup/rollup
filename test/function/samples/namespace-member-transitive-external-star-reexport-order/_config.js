module.exports = defineTest({
	description:
		'keeps the export order of direct and transitive external star reexports in merged namespaces',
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
