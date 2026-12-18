const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = defineTest({
	description: 'maps an entry that only re-exports a generated shim',
	options: { output: { name: 'bundle' }, shimMissingExports: true },
	warnings: [
		{
			binding: 'missing',
			code: 'SHIMMED_EXPORT',
			exporter: path.join(__dirname, 'empty.js'),
			message: 'Missing export "missing" has been shimmed in module "empty.js".'
		}
	],
	test(code, map) {
		assert.deepEqual(map.sources, ['../main.js']);
	}
});
