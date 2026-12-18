const assert = require('node:assert/strict');

const jsxCode = 'const element = <div />;';
const getElementType = ast => ast.body[0].declarations[0].init.type;

module.exports = defineTest({
	description: 'reads parse options from the prototype chain and from non-enumerable properties',
	options: {
		plugins: [
			{
				name: 'test',
				async buildStart() {
					const optionsFromPrototype = Object.create({ async: false, jsx: true });
					assert.equal(getElementType(this.parse(jsxCode, optionsFromPrototype)), 'JSXElement');

					const optionsFromPrototypeWithGetters = Object.create({
						get async() {
							return true;
						},
						get jsx() {
							return true;
						}
					});
					assert.equal(
						getElementType(await this.parse(jsxCode, optionsFromPrototypeWithGetters)),
						'JSXElement'
					);

					const optionsWithHiddenEditor = { jsx: true };
					Object.defineProperty(optionsWithHiddenEditor, 'codeEditor', {
						enumerable: false,
						value: true
					});
					const { ast, codeEditor } = this.parse(jsxCode, optionsWithHiddenEditor);
					assert.equal(getElementType(ast), 'JSXElement');
					assert.equal(codeEditor.toString(), jsxCode);
				}
			}
		]
	}
});
