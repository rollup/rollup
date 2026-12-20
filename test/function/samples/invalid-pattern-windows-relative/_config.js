module.exports = defineTest({
	description: 'throws for Windows-style relative patterns',
	options: {
		output: { entryFileNames: '..\\[name].js' }
	},
	generateError: {
		code: 'VALIDATION_ERROR',
		message:
			'Invalid pattern "..\\[name].js" for "output.entryFileNames", patterns can be neither absolute nor relative paths. If you want your files to be stored in a subdirectory, write its name without a leading slash like this: subdirectory/pattern.'
	}
});
