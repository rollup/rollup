export default [
	{
		input: 'src/main.js',
		output: { dir: 'src' },
		watch: { allowInputInsideOutputPath: true, skipWrite: true }
	},
	{
		input: 'src/main.js',
		output: { dir: 'src' },
		watch: { skipWrite: true }
	}
];
