const path = require('node:path');
const ID_REEXPORT = path.join(__dirname, 'reexport.js');

module.exports = defineTest({
	description:
		'warns once when an ambiguous external star member is both imported by name and accessed through a namespace',
	options: {
		external: ['first', 'second']
	},
	context: {
		require(id) {
			return { shared: id };
		}
	},
	warnings: [
		{
			code: 'UNUSED_EXTERNAL_IMPORT',
			exporter: 'second',
			ids: [ID_REEXPORT],
			message:
				'"shared" is imported from external module "second" but never used in "reexport.js".',
			names: ['shared']
		},
		{
			binding: 'shared',
			code: 'AMBIGUOUS_EXTERNAL_NAMESPACES',
			ids: ['first', 'second'],
			message:
				'Ambiguous external namespace resolution: "reexport.js" re-exports "shared" from one of the external modules "first" and "second", guessing "first".',
			reexporter: ID_REEXPORT
		}
	]
});
