export default {
	input: 'main.js',
	output: { file: '_actual.js', format: 'es' },
	plugins: [
		{
			name: 'signal-bundle-written',
			writeBundle(_options, bundle) {
				process.stderr.write(`test bundle written: ${JSON.stringify(bundle['_actual.js'].code)}\n`);
			}
		}
	]
};
