const assert = require('node:assert/strict');
const { decodeScopes, flattenScopes } = require('../../decodedScopes.js');

module.exports = defineTest({
	description:
		'nests a generated range in the enclosing scope range when the first mapped position is in a child scope',
	formats: ['es'],
	options: {
		output: { sourcemapScopes: true }
	},
	test(code, map) {
		const { generatedRanges, names, originalScopes } = decodeScopes(map);
		const flattenedScopes = flattenScopes(originalScopes[0]);

		// The first mapped segment of the chunk is inside the function, so the module
		// range has to start there as well instead of after the function.
		assert.equal(generatedRanges.length, 1);
		const [moduleRange] = generatedRanges;
		const moduleScope = originalScopes[0][0];
		assert.equal(names[moduleScope.kind], 'module');
		assert.equal(moduleRange.definition.source, 0);
		assert.equal(moduleRange.definition.scope, flattenedScopes.indexOf(moduleScope));
		assert.deepEqual(moduleRange.start, { column: 0, line: 0 });

		const [functionRange] = moduleRange.children;
		const functionScope = moduleScope.children[0];
		assert.equal(names[functionScope.kind], 'function');
		assert.equal(functionRange.definition.scope, flattenedScopes.indexOf(functionScope));
		assert.deepEqual(functionRange.start, moduleRange.start);

		const blockRange = functionRange.children[0];
		const blockScope = functionScope.children[0];
		assert.equal(names[blockScope.kind], 'block');
		assert.equal(blockRange.definition.scope, flattenedScopes.indexOf(blockScope));
		assert.ok(code.includes('const inner'));
	}
});
