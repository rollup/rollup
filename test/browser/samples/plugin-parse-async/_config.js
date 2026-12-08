const assert = require('node:assert/strict');
const { loader } = require('../../../testHelpers.js');

const moduleCode = `const message = 'hello';
console.log(message);`;

module.exports = defineTest({
	description:
		'parses asynchronously with `this.parse(code, { async: true })` in the browser build',
	options: {
		plugins: [
			loader({ main: moduleCode }),
			{
				name: 'async-parse',
				async transform(code) {
					const parseResult = this.parse(code, { async: true, codeEditor: true });
					assert.ok(parseResult instanceof Promise);
					const { ast, codeEditor } = await parseResult;
					assert.deepStrictEqual(ast, this.parse(code, { codeEditor: true }).ast);
					const literal = ast.body[0].declarations[0].init;
					assert.equal(literal.value, 'hello');
					codeEditor.overwrite(literal.start, literal.end, `'world'`);
					return codeEditor.toString();
				}
			}
		]
	}
});
