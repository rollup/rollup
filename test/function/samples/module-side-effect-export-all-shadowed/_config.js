const path = require('node:path');
const ID_EXTERNAL_EFFECT = path.join(__dirname, 'external-effect.js');

module.exports = defineTest({
	description:
		'ignores side effects of modules in an "export *" that does not provide the used export',
	options: {
		external: ['external'],
		plugins: [
			{
				name: 'ignore-side-effects',
				transform(_code, id) {
					return { moduleSideEffects: id.endsWith('effect.js') };
				}
			}
		]
	},
	context: {
		require() {
			return {};
		}
	},
	warnings: [
		{
			code: 'UNUSED_EXTERNAL_IMPORT',
			exporter: 'external',
			ids: [ID_EXTERNAL_EFFECT],
			message:
				'"foo" is imported from external module "external" but never used in "external-effect.js".',
			names: ['foo']
		}
	]
});
