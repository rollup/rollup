// The browser bundle fetches its wasm binary, which node's fetch cannot read from
// a file URL.
const { readFile } = require('node:fs/promises');

global.fetch = url => readFile(url.href.replace('file://', ''));
