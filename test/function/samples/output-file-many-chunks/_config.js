const dynamicModuleIds = Array.from({ length: 11 }, (_, index) => `dynamic${index + 1}`);

module.exports = defineTest({
	description: 'limits the number of listed chunks when using the file option for many chunks',
	options: {
		input: 'main',
		output: { file: 'bundle.js' },
		plugins: [
			{
				name: 'virtual-modules',
				resolveId: id => id,
				load: id =>
					id === 'main'
						? dynamicModuleIds.map(dynamicId => `import('${dynamicId}');`).join('\n')
						: `console.log('${id}');`
			}
		]
	},
	generateError: {
		code: 'INVALID_OPTION',
		message:
			'Invalid value for option "output.file" - when building multiple chunks, the "output.dir" option must be used, not "output.file". To inline dynamic imports, set the "inlineDynamicImports" option. The build would generate the chunks "main" (main), "dynamic1" (dynamic1), "dynamic2" (dynamic2), "dynamic3" (dynamic3), "dynamic4" (dynamic4), "dynamic5" (dynamic5), "dynamic6" (dynamic6), "dynamic7" (dynamic7), "dynamic8" (dynamic8), "dynamic9" (dynamic9) and 2 more.',
		url: 'https://rollupjs.org/configuration-options/#output-dir'
	}
});
