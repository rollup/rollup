const { loader } = require('../../../testHelpers.js');

module.exports = defineTest({
	description: 'throws for a bare ".." pattern',
	options: {
		plugins: loader({ main: 'export default 42;' }),
		output: { entryFileNames: '..' }
	},
	generateError: {
		code: 'VALIDATION_ERROR',
		message:
			'Invalid pattern ".." for "output.entryFileNames", patterns can be neither absolute nor relative paths. If you want your files to be stored in a subdirectory, write its name without a leading slash like this: subdirectory/pattern.'
	}
});
