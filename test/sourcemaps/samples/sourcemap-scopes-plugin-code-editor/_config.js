const assert = require('node:assert/strict');
const { decodeScopes, flattenScopes } = require('../../decodedScopes.js');

module.exports = defineTest({
	description:
		'adds scopes to a map that a plugin generates from a code editor without editing the code',
	formats: ['es'],
	options: {
		output: { sourcemapScopes: true },
		plugins: [
			{
				name: 'code-editor-map',
				transform(code) {
					const { codeEditor } = this.parse(code, { codeEditor: true });
					assert.equal(codeEditor.hasChanged(), false);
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
		assert.equal(originalScopes.length, map.sources.length);

		const [moduleScope] = originalScopes[0];
		assert.equal(names[moduleScope.kind], 'module');
		assert.equal(moduleScope.isStackFrame, true);
		assert.deepEqual(moduleScope.variables.map(name => names[name]).sort(), ['outer', 'result']);

		const [functionScope] = moduleScope.children;
		assert.equal(names[functionScope.kind], 'function');
		assert.equal(names[functionScope.name], 'outer');
		assert.equal(functionScope.isStackFrame, true);
		assert.deepEqual(
			functionScope.variables.map(name => names[name]),
			['value']
		);

		const [blockScope] = functionScope.children;
		assert.equal(names[blockScope.kind], 'block');
		assert.equal(blockScope.isStackFrame, false);
		assert.deepEqual(
			blockScope.variables.map(name => names[name]),
			['scoped']
		);

		// The parser-derived tree keeps the module range enclosing the function, which
		// in turn encloses the block.
		const flattenedScopes = flattenScopes(originalScopes[0]);
		assert.equal(generatedRanges.length, 1);
		const [moduleRange] = generatedRanges;
		assert.equal(flattenedScopes[moduleRange.definition.scope], moduleScope);
		const [functionRange] = moduleRange.children;
		assert.equal(flattenedScopes[functionRange.definition.scope], functionScope);
		const [blockRange] = functionRange.children;
		assert.equal(flattenedScopes[blockRange.definition.scope], blockScope);

		// The editor cannot know which expression evaluates to a variable, but every
		// variable of the referenced scope is listed.
		for (const range of [moduleRange, functionRange, blockRange]) {
			const definition = flattenedScopes[range.definition.scope];
			assert.equal(range.bindings.length, definition.variables.length);
			assert.ok(range.bindings.every(binding => binding === 0));
		}
		assert.ok(code.includes('const scoped = value + 1'));
	}
});
