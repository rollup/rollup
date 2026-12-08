const assert = require('node:assert/strict');
const { decodeScopes, flattenScopes } = require('../../../helpers/decodedScopes.js');

const getSourceIndex = (map, fileName) =>
	map.sources.findIndex(source => source.endsWith(`/${fileName}`) || source === fileName);

const formatScope = (scope, names) =>
	`${names[scope.kind]}${scope.name === null ? '' : ` ${names[scope.name]}`}`;

module.exports = defineTest({
	description: 'describes the scopes of all constructs that create a scope',
	formats: ['es'],
	test(code, map) {
		const { names, originalScopes } = decodeScopes(map);
		const mainScopes = originalScopes[getSourceIndex(map, 'main.js')];
		const flattenedScopes = flattenScopes(mainScopes);

		// Loops contribute the scope of the loop as well as the scope of their body block,
		// a switch statement contributes its scope as well as the explicit block of a case,
		// while function, class and catch clause bodies are part of the scope of the
		// construct itself.
		assert.deepEqual(
			flattenedScopes.map(scope => formatScope(scope, names)),
			[
				'module',
				'class Counter',
				'block',
				'function',
				'function',
				'function exercise',
				'class Named',
				'function',
				'block',
				'catch',
				'block',
				'block',
				'block',
				'block',
				'block',
				'block',
				'block',
				'block',
				'function inCaseHelper'
			]
		);
		const moduleScope = mainScopes[0];
		assert.deepEqual(
			moduleScope.variables.map(name => names[name]),
			['counters', 'Counter', 'exercise', 'inCaseHelper']
		);
		const catchScope = flattenedScopes.find(scope => names[scope.kind] === 'catch');
		assert.deepEqual(
			catchScope.variables.map(name => names[name]),
			['error']
		);
		const exerciseScope = flattenedScopes.find(
			scope => names[scope.kind] === 'function' && names[scope.name] === 'exercise'
		);
		assert.deepEqual(exerciseScope.variables.map(name => names[name]).sort(), [
			'classExpression',
			'iterable',
			'status'
		]);
		// The scope of a switch statement starts after its discriminant, which is evaluated
		// in the surrounding scope.
		const switchScope = flattenedScopes.find(scope => scope.start.line === 40);
		assert.equal(names[switchScope.kind], 'block');
		assert.equal(switchScope.start.column, 15);
		assert.equal(switchScope.end.line, 45);
	}
});
