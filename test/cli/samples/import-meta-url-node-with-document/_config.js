const { execFileSync } = require('node:child_process');

module.exports = defineTest({
	command: 'rollup main.js --format cjs --file _actual/bundle.cjs --silent',
	description: 'uses a file URL for import.meta.url in Node when document is defined',
	test() {
		execFileSync(process.execPath, ['check.cjs']);
	}
});
