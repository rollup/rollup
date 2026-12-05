const path = require('node:path');
const ID_MAIN = path.join(__dirname, 'main.js');

module.exports = defineTest({
	description:
		'warns about an unused named external import when the same member is accessed through a namespace',
	options: {
		external: ['external']
	},
	context: {
		require(id) {
			return { foo: id };
		}
	},
	warnings: [
		{
			code: 'UNUSED_EXTERNAL_IMPORT',
			exporter: 'external',
			ids: [ID_MAIN],
			message:
				'"foo" is imported from external module "external" but never used in "main.js".',
			names: ['foo']
		}
	]
});
