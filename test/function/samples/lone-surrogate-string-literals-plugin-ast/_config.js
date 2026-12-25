const assert = require('node:assert/strict');
const path = require('node:path');

const ID_MAIN = path.join(__dirname, 'main.js');
const ID_WITHOUT_BUFFER = path.join(__dirname, 'without-buffer.js');

const { Buffer } = globalThis;
const assertParsedValues = context => {
	for (const value of ['\uD800', '\uD800\uFEFF', '\uFEFF\uD800', 'a\uDC00\uD83D\uDE00']) {
		const [statement] = context.parse(`x = ${JSON.stringify(value)}`).body;
		assert.strictEqual(statement.expression.right.value, value);
	}
};

module.exports = defineTest({
	description:
		'preserves lone surrogates in strings and templates of ASTs returned by a plugin, with and without a global Buffer',
	options: {
		plugins: [
			{
				buildStart() {
					assertParsedValues(this);
					globalThis.Buffer = undefined;
					assertParsedValues(this);
					globalThis.Buffer = Buffer;
				},
				transform(code, id) {
					if (id === ID_WITHOUT_BUFFER) {
						globalThis.Buffer = undefined;
					}
					return { ast: this.parse(code), code, map: null };
				},
				moduleParsed({ id }) {
					if (id === ID_WITHOUT_BUFFER) {
						globalThis.Buffer = Buffer;
					}
				},
				buildEnd() {
					globalThis.Buffer = Buffer;
				}
			}
		]
	},
	warnings: [
		{
			code: 'MODULE_LEVEL_DIRECTIVE',
			id: ID_MAIN,
			message: `main.js (1:0): Module level directives cause errors when bundled, "\\uD800" in "main.js" was ignored.`,
			pos: 0,
			loc: {
				column: 0,
				file: ID_MAIN,
				line: 1
			},
			frame: `
				1: '\\uD800';
				   ^
				2:
				3: import './without-buffer.js';`
		}
	],
	after() {
		globalThis.Buffer = Buffer;
	}
});
