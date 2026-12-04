#!/usr/bin/env node

const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { Readable } = require('node:stream');

const content = readFileSync(join(__dirname, 'main.js'), 'utf8');

delete process.stdin;
process.stdin = new Readable({
	encoding: 'utf8',
	read() {
		this.push(content);
		this.push(null);
	}
});

require('../../../../../dist/bin/rollup');
