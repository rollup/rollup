const path = require('node:path');
const ID_DIRECT = path.join(__dirname, 'direct.js');

module.exports = defineTest({
	description:
		'keeps the direct external importer when a transitive namespace probe precedes an unused named import',
	options: {
		external: ['external']
	},
	context: {
		require() {
			return { foo: 'external' };
		}
	},
	warnings: [
		{
			code: 'UNUSED_EXTERNAL_IMPORT',
			exporter: 'external',
			ids: [ID_DIRECT],
			message: '"foo" is imported from external module "external" but never used in "direct.js".',
			names: ['foo']
		}
	]
});
