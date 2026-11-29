const assert = require('node:assert/strict');
const { decodeScopes, flattenScopes, getContainingChain } = require('../../decodedScopes.js');

const INSERTED_LINE_COUNTS = { inner: 3, outer: 1 };

module.exports = defineTest({
	description: 'keeps the scope of a function when a plugin inserts lines into it',
	formats: ['es'],
	options: {
		output: { sourcemapScopes: true },
		plugins: [
			{
				name: 'insert-lines',
				transform(code) {
					const { ast, codeEditor } = this.parse(code, { codeEditor: true });
					for (const declaration of ast.body) {
						if (declaration.type !== 'FunctionDeclaration') {
							continue;
						}
						const name = declaration.id.name;
						const insertedLines = new Array(INSERTED_LINE_COUNTS[name])
							.fill(`marker('${name}');`)
							.join('\n');
						const [firstStatement] = declaration.body.body;
						codeEditor.appendLeft(firstStatement.start, `${insertedLines}\n`);
					}
					return {
						code: codeEditor.toString(),
						map: codeEditor.generateMap({ scopes: true })
					};
				}
			}
		]
	},
	test(code, map) {
		const { generatedRanges, names, originalScopes } = decodeScopes(map);
		const flattenedScopes = flattenScopes(originalScopes[0]);
		const rangeByFunctionName = new Map();
		for (const range of flattenScopes(generatedRanges)) {
			const scope = flattenedScopes[range.definition.scope];
			if (names[scope.kind] !== 'function') {
				continue;
			}
			const name = names[scope.name];
			assert.equal(rangeByFunctionName.has(name), false, `"${name}" has more than one range`);
			rangeByFunctionName.set(name, range);
		}
		const lines = code.split('\n');
		for (const [name, lineCount] of Object.entries(INSERTED_LINE_COUNTS)) {
			const insertedLines = lines.flatMap((line, index) =>
				line.includes(`marker('${name}')`) ? [index] : []
			);
			assert.equal(insertedLines.length, lineCount);
			const range = rangeByFunctionName.get(name);
			assert.ok(range, `"${name}" has no range`);
			for (const line of insertedLines) {
				assert.ok(
					getContainingChain(generatedRanges, { column: 0, line }).includes(range),
					`the range of "${name}" does not cover the inserted line ${line + 1}`
				);
			}
		}
	}
});
