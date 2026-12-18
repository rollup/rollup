const assert = require('node:assert/strict');
const { decodeScopes, flattenScopes } = require('../../../helpers/decodedScopes.js');

const getSourceIndex = (map, fileName) =>
	map.sources.findIndex(source => source.endsWith(`/${fileName}`) || source === fileName);

module.exports = defineTest({
	description: 'emits original scopes and generated ranges that cover the emitted code',
	formats: ['es'],
	test(code, map) {
		const { generatedRanges, names, originalScopes } = decodeScopes(map);
		const mainScopes = originalScopes[getSourceIndex(map, 'main.js')];
		const mathScopes = originalScopes[getSourceIndex(map, 'math.js')];
		const flattenedMainScopes = flattenScopes(mainScopes);
		const flattenedMathScopes = flattenScopes(mathScopes);
		assert.equal(originalScopes.length, map.sources.length);

		const moduleScope = mainScopes[0];
		assert.equal(names[moduleScope.kind], 'module');
		assert.equal(moduleScope.name, null);
		assert.equal(moduleScope.isStackFrame, false);
		assert.deepEqual(
			moduleScope.variables.map(name => names[name]),
			['add', 'result', 'removed', 'outer']
		);

		const [functionScope] = moduleScope.children;
		assert.equal(names[functionScope.kind], 'function');
		assert.equal(names[functionScope.name], 'outer');
		assert.deepEqual(
			functionScope.variables.map(name => names[name]),
			['value']
		);

		const [blockScope] = functionScope.children;
		assert.equal(names[blockScope.kind], 'block');
		assert.deepEqual(
			blockScope.variables.map(name => names[name]),
			['scoped']
		);

		// Every module becomes a top level range of its own so a range always refers to
		// the module scope it was generated from.
		assert.equal(generatedRanges.length, 2);
		assert.deepEqual(
			generatedRanges.map(range => range.definition.source),
			[getSourceIndex(map, 'math.js'), getSourceIndex(map, 'main.js')]
		);

		const [mathRange, mainRange] = generatedRanges;
		assert.equal(mathRange.stackFrameType, 'none');
		assert.equal(mainRange.stackFrameType, 'none');
		const mathScope = mathScopes[0];
		assert.equal(mathRange.definition.scope, flattenedMathScopes.indexOf(mathScope));
		assert.deepEqual(
			mathRange.bindings.map(index => names[index - 1] ?? null),
			mathScope.variables.map(name => names[name])
		);

		// The tree-shaken declaration stays visible but has no expression that evaluates to it.
		const removedIndex = moduleScope.variables.findIndex(name => names[name] === 'removed');
		assert.ok(removedIndex >= 0);
		assert.equal(mainRange.bindings[removedIndex], 0);
		assert.ok(!code.includes('removed'));

		// An imported name is bound to the variable its export resolved to.
		const importedIndex = moduleScope.variables.findIndex(name => names[name] === 'add');
		assert.ok(importedIndex >= 0);
		assert.equal(names[mainRange.bindings[importedIndex] - 1], 'add');

		// Concatenated modules nest their scopes inside their own module range.
		const outerRange = mainRange.children.find(
			child =>
				child.definition && child.definition.scope === flattenedMainScopes.indexOf(functionScope)
		);
		assert.ok(outerRange, 'expected a generated range for the outer function');
		assert.equal(outerRange.stackFrameType, 'original');
		assert.deepEqual(
			outerRange.bindings.map(index => names[index - 1] ?? null),
			['value']
		);
		const blockRange = outerRange.children.find(
			child =>
				child.definition && child.definition.scope === flattenedMainScopes.indexOf(blockScope)
		);
		assert.ok(blockRange, 'expected a generated range for the block scope');
		assert.equal(blockRange.stackFrameType, 'none');
		assert.deepEqual(
			blockRange.bindings.map(index => names[index - 1] ?? null),
			['scoped']
		);
	}
});
