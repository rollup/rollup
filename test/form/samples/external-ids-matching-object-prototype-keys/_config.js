module.exports = defineTest({
	description:
		'does not mistake inherited object properties for entries of output.paths and output.globals',
	expectedWarnings: ['MISSING_GLOBAL_NAME'],
	options: {
		external: ['constructor', 'toString', 'hasOwnProperty', '__proto__'],
		output: { name: 'bundle' }
	}
});
