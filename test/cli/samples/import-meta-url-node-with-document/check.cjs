const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { runInNewContext } = require('node:vm');

globalThis.document = { baseURI: 'http://localhost/', currentScript: null };

const bundlePath = require.resolve('./_actual/bundle.cjs');
const assetUrl = pathToFileURL(join(__dirname, '_actual', 'asset.txt'));
assert.deepStrictEqual(require(bundlePath), {
	assetUrl: assetUrl.href,
	assetUrlObject: assetUrl,
	moduleUrl: pathToFileURL(bundlePath).href
});

const bundle = readFileSync(bundlePath, 'utf8');
for (const module of [undefined, null, { exports: {} }]) {
	const exports = {};
	runInNewContext(bundle, { URL, document, exports, module });
	assert.deepStrictEqual(exports, {
		assetUrl: 'http://localhost/asset.txt',
		assetUrlObject: new URL('http://localhost/asset.txt'),
		moduleUrl: 'http://localhost/bundle.cjs'
	});
}
