const assert = require('node:assert/strict');
const { decodeScopes, flattenScopes } = require('../../decodedScopes.js');

const getVariableNames = (map, scope) => scope.variables.map(name => map.names[name]);

module.exports = defineTest({
	description: 'describes scopes of named function expressions and statements without blocks',
	formats: ['es'],
	options: {
		output: { sourcemapScopes: true }
	},
	test(code, map) {
		const { names, originalScopes } = decodeScopes(map);
		const [moduleScope] = originalScopes[0];
		const scopes = flattenScopes(originalScopes[0]);

		// "default" is an export name, not a declaration in the source.
		assert.deepEqual(getVariableNames(map, moduleScope), ['named', 'run']);

		const namedFunction = scopes.find(scope => names[scope.name] === 'inner');
		assert.equal(names[namedFunction.kind], 'function');
		// The name of a named function expression is declared in the function, and the
		// parameter is listed once even though Rollup stores it in two scopes.
		assert.deepEqual(getVariableNames(map, namedFunction), ['value', 'inner']);
		// Neither the function name nor the braceless if statements may create scopes.
		assert.deepEqual(namedFunction.children, []);

		const arrowFunction = scopes.find(scope => getVariableNames(map, scope).includes('inArrow'));
		assert.ok(arrowFunction, 'expected a scope for the arrow function in the switch discriminant');
		assert.equal(names[arrowFunction.kind], 'function');
		assert.deepEqual(getVariableNames(map, arrowFunction), ['inArrow', 'innerValue']);
	}
});
