const { execFileSync } = require('node:child_process');

module.exports = defineTest({
	command: 'rollup --config --silent',
	description: 'uses file URLs for import.meta.url and emitted assets in Node with a document',
	test() {
		execFileSync(process.execPath, ['check.cjs']);
	}
});
