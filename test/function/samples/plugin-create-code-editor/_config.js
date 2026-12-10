const assert = require('node:assert/strict');

module.exports = defineTest({
	description: 'edits code that was not parsed via `this.createCodeEditor`',
	options: {
		plugins: [
			{
				name: 'test',
				transform(code) {
					const codeEditor = this.createCodeEditor(code);
					assert.equal(codeEditor.original, code);
					assert.equal(codeEditor.hasChanged(), false);
					const answerPosition = code.indexOf('41');
					codeEditor.overwrite(answerPosition, answerPosition + 2, '42');
					assert.equal(codeEditor.hasChanged(), true);
					return { code: codeEditor.toString(), map: codeEditor.generateMap() };
				}
			}
		]
	}
});
