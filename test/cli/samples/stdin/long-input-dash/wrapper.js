#!/usr/bin/env node

const { Readable } = require('node:stream');
delete process.stdin;
process.stdin = Readable.from(["0 && fail() || console.log('PASS');"], { encoding: 'utf8' });

require('../../../../../dist/bin/rollup');
