module.exports = defineTest({
	description: 'lists the generated chunks when using the file option for multiple chunks',
	options: {
		output: { file: 'bundle.js' }
	},
	generateError: {
		code: 'INVALID_OPTION',
		message:
			'Invalid value for option "output.file" - when building multiple chunks, the "output.dir" option must be used, not "output.file". To inline dynamic imports, set the "inlineDynamicImports" option. The build would generate the chunks "main" (main.js), "first" (first.js), "second" (nested/second.js), "shared".',
		url: 'https://rollupjs.org/configuration-options/#output-dir'
	}
});
