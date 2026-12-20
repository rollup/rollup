module.exports = defineTest({
	description: 'resolves external ids matching inherited object properties',
	options: {
		external: ['constructor', 'toString', 'hasOwnProperty', '__proto__']
	},
	context: {
		require: id => id
	}
});
