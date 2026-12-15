const path = require('node:path');
const ID_REEXPORT = path.join(__dirname, 'reexport.js');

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
	warnings: [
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
