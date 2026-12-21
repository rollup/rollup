module.exports = defineTest({
	description:
		'passes external ids matching inherited object properties to output.paths and output.globals functions',
	options: {
		external: ['constructor', 'toString', 'hasOwnProperty', '__proto__'],
		output: {
			name: 'bundle',
			paths: id => `paths/${id}.js`,
			globals: id => `globals_${id.replace(/\W/g, '_')}`
		}
	}
});
