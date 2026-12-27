module.exports = defineTest({
	description: 'deconflicts globals used to resolve asset and module URLs in nested scopes',
	formats: ['es', 'cjs', 'umd'],
	options: {
		output: { name: 'bundle' },
		plugins: [
			{
				name: 'asset',
				transform(code) {
					const id = this.emitFile({ type: 'asset', fileName: 'logo.svg', source: '<svg/>' });
					return code.replace('ASSET_URL', `import.meta.ROLLUP_FILE_URL_${id}`);
				}
			}
		]
	}
});
