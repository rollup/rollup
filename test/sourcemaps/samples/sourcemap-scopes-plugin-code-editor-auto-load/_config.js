const assert = require('node:assert/strict');
const { decodeScopes, flattenScopes } = require('../../decodedScopes.js');

const loadedCode = `export function loadScope() {
	const loadedValue = 1;
	return loadedValue + 1;
}
loadScope();
`;

module.exports = defineTest({
	description: 'includes the scopes of a code editor map from the load hook by default',
	formats: ['es'],
	options: {
		output: { sourcemapScopes: true },
		plugins: [
			{
				name: 'load-code-editor',
				load(id) {
					if (!id.endsWith('main.js')) return null;
					const { codeEditor } = this.parse(loadedCode, { codeEditor: true });
					codeEditor.append('\n// loaded by a plugin\n');
					return {
						code: codeEditor.toString(),
						map: codeEditor.generateMap({ source: id })
					};
				}
			}
		]
	},
	test(code, map) {
		const { names, originalScopes } = decodeScopes(map);
		assert.ok(code.includes('// loaded by a plugin'));
		assert.ok(code.includes('const loadedValue = 1;'));
		const index = map.sources.findIndex(source => source.endsWith('main.js'));
		assert.notStrictEqual(index, -1);
		const variables = flattenScopes(originalScopes[index]).flatMap(scope =>
			scope.variables.map(name => names[name])
		);
		assert.ok(
			variables.includes('loadedValue'),
			'the editor map from the load hook provides the scopes of the bundle'
		);
	}
});
