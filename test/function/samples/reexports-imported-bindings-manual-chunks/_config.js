const assert = require('node:assert/strict');
const path = require('node:path');

const outputOptions = {
	chunkFileNames: '[name].js',
	manualChunks(id) {
		const name = path.basename(id, '.js');
		if (name === 'vendor-a' || name === 'vendor-b') {
			return name;
		}
	},
	minifyInternalExports: false
};

module.exports = defineTest({
	description: 'keeps imported reexports, aliases and direct reexports across manual chunks',
	options: {
		output: outputOptions
	},
	exports(exports) {
		assert.deepStrictEqual(Object.keys(exports).sort(), [
			'aliasOne',
			'aliasTwo',
			'fromOther',
			'onlyReexport',
			'sum',
			'update'
		]);
		assert.strictEqual(exports.aliasOne, 1);
		assert.strictEqual(exports.aliasTwo, 1);
		assert.strictEqual(exports.fromOther, 8);
		assert.strictEqual(exports.onlyReexport, 2);
		assert.strictEqual(exports.sum, 13);
		exports.update();
		assert.strictEqual(exports.aliasOne, 2);
		assert.strictEqual(exports.aliasTwo, 2);
	},
	async bundle(bundle) {
		const { output } = await bundle.generate({ ...outputOptions, format: 'es' });
		const entry = output.find(chunk => chunk.fileName === 'main.js');
		assert.deepStrictEqual(entry.exports, [
			'aliasOne',
			'aliasTwo',
			'fromOther',
			'onlyReexport',
			'sum',
			'update'
		]);
		assert.match(entry.code, /import \{ shared, onlyImport \} from '\.\/vendor-a\.js';/);
		assert.match(entry.code, /export \{ onlyReexport, update \} from '\.\/vendor-a\.js';/);
		assert.match(entry.code, /import \{ other \} from '\.\/vendor-b\.js';/);
		assert.match(
			entry.code,
			/export \{ shared as aliasOne, shared as aliasTwo, other as fromOther, sum \};/
		);
	}
});
