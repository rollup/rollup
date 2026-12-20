module.exports = defineTest({
	description:
		'still applies output.paths and output.globals entries to external ids matching inherited object properties',
	expectedWarnings: ['MISSING_GLOBAL_NAME'],
	options: {
		external: ['constructor', 'toString', 'hasOwnProperty', '__proto__'],
		output: {
			name: 'bundle',
			paths: { toString: 'custom/to-string.js', ['__proto__']: 'custom/proto.js' },
			globals: { toString: 'customToString', ['__proto__']: 'customProto' }
		}
	}
});
