const path = require('node:path');
const ID_MAIN = path.join(__dirname, 'main.js');
const ID_INTERNAL1 = path.join(__dirname, 'internal1.js');
const ID_INTERNAL2 = path.join(__dirname, 'internal2.js');
const ID_REEXPORT = path.join(__dirname, 'reexport.js');

module.exports = defineTest({
	description:
		'warns when a namespace member is provided by two internal star reexports while an external star is present',
	options: {
		external: ['external']
	},
	context: {
		require(id) {
			return { known: id };
		}
	},
	warnings: [
		{
			code: 'UNUSED_EXTERNAL_IMPORT',
			exporter: 'external',
			ids: [ID_REEXPORT],
			message:
				'"known" is imported from external module "external" but never used in "reexport.js".',
			names: ['known']
		},
		{
			binding: 'known',
			code: 'NAMESPACE_CONFLICT',
			ids: [ID_INTERNAL1, ID_INTERNAL2],
			message:
				'Conflicting namespaces: "reexport.js" re-exports "known" from one of the modules "internal1.js" and "internal2.js" (will be ignored).',
			reexporter: ID_REEXPORT
		},
		{
			binding: 'known',
			code: 'MISSING_EXPORT',
			exporter: ID_REEXPORT,
			id: ID_MAIN,
			message: 'main.js (3:22): "known" is not exported by "reexport.js", imported by "main.js".',
			url: 'https://rollupjs.org/troubleshooting/#error-name-is-not-exported-by-module',
			pos: 60,
			loc: {
				column: 22,
				file: ID_MAIN,
				line: 3
			},
			frame: `
				1: import * as ns from './reexport.js';
				2:
				3: assert.strictEqual(ns.known, undefined);
				                         ^`
		}
	]
});
