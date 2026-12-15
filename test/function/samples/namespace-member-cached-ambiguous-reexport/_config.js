const path = require('node:path');
const ID_B = path.join(__dirname, 'b.js');

module.exports = defineTest({
	description:
		'warns about an ambiguous star when an explicit reexport reuses a probe cached under another namespace',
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
				'Ambiguous external namespace resolution: "b.js" re-exports "shared" from one of the external modules "first" and "second", guessing "first".',
			reexporter: ID_B
		}
	]
});
