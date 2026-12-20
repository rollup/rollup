module.exports = defineTest({
	description: 'keeps block and empty statements adjacent to do in compact output',
	options: {
		output: {
			compact: true
		}
	}
});
