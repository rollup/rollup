const path = require('node:path');
const ID_REEXPORT = path.join(__dirname, 'reexport.js');

module.exports = defineTest({
	description:
		'keeps namespace member access dynamic and warns when several external star reexports share a name',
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
