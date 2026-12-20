module.exports = defineTest({
	description: 'wraps default exported anonymous class expressions inside the SystemJS export call',
	formats: ['system'],
	options: {
		output: {
			name: 'bundle'
		}
	}
});
