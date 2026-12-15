const path = require('node:path');
const ID_A = path.join(__dirname, 'a.js');

module.exports = defineTest({
	description:
		'warns once at the accessed namespace when nested external star reexports are ambiguous',
	options: {
		external: ['first', 'second', 'third']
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
			ids: ['first', 'second', 'third'],
			message:
				'Ambiguous external namespace resolution: "a.js" re-exports "shared" from one of the external modules "first", "second" and "third", guessing "first".',
			reexporter: ID_A
		}
	]
});
