const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');

globalThis.document = { baseURI: 'http://localhost/', currentScript: null };

const bundlePath = require.resolve('./_actual/bundle.cjs');
assert.strictEqual(require(bundlePath), pathToFileURL(bundlePath).href);
