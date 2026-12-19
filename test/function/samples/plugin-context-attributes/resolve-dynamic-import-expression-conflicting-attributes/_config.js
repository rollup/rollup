const path = require('node:path');

const compositeId = (rawId, attributes) =>
	`${rawId}?attributes=${encodeURIComponent(JSON.stringify(attributes))}`;

module.exports = defineTest({
	description:
		'throws when explicit attributes returned from resolveDynamicImport for an expression conflict with attributes encoded in the id',
	options: {
		plugins: [
			{
				name: 'test',
				resolveDynamicImport(specifier) {
					if (typeof specifier !== 'string') {
						return {
							attributes: { type: 'explicit' },
							id: compositeId('conflict-target', { type: 'encoded' })
						};
					}
				}
			}
		]
	},
	error: {
		code: 'CONFLICTING_MODULE_ATTRIBUTES',
		message:
			'Cannot use the import attributes {"type":"explicit"} for "conflict-target" as its module id already encodes the import attributes {"type":"encoded"}.',
		watchFiles: [path.join(__dirname, 'main.js')]
	}
});
