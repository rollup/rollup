const path = require('node:path');

module.exports = defineTest({
	description: 'finds a shimmed export via "export *" after other exports have been looked up',
	options: {
		shimMissingExports: true
	},
	warnings: [
		{
			binding: 'missing',
			code: 'SHIMMED_EXPORT',
			exporter: path.join(__dirname, 'source.js'),
			message: 'Missing export "missing" has been shimmed in module "source.js".'
		}
	]
});
