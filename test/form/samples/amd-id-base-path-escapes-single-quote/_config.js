module.exports = defineTest({
	description: 'escapes single quotes in the AMD id via amd.basePath',
	formats: ['amd', 'umd'],
	options: {
		output: {
			amd: { autoId: true, basePath: "quo'te" },
			name: 'myBundle'
		}
	}
});
