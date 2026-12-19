module.exports = defineTest({
	description: 'allows entry file name patterns in a directory starting with two dots',
	options: {
		output: { entryFileNames: '..foo/[name].js' }
	}
});
