module.exports = {
	input: 'main.js',
	output: { file: '_actual/bundle.cjs', format: 'cjs' },
	plugins: [
		{
			name: 'emit-asset',
			transform(code) {
				const assetId = this.emitFile({ type: 'asset', fileName: 'asset.txt', source: 'asset' });
				return code.replaceAll('ASSET_ID', assetId);
			}
		}
	]
};
