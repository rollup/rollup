import assert from 'node:assert';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const fileName = join(__dirname, 'rollup.config.js');
const url = pathToFileURL(fileName).href;

assert.strictEqual(import.meta.url, url);
assert.strictEqual(import.meta.filename, fileName);
assert.strictEqual(import.meta.dirname, __dirname);
assert.deepStrictEqual(import.meta, { url, filename: fileName, dirname: __dirname });

export default {
	input: 'main.js',
	output: { format: 'es' }
};
