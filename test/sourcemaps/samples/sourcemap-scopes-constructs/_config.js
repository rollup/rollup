const assert = require('node:assert/strict');
const { decodeScopes, flattenScopes } = require('../../../helpers/decodedScopes.js');

const getSourceIndex = (map, fileName) =>
	map.sources.findIndex(source => source.endsWith(`/${fileName}`) || source === fileName);

const formatScope = (scope, names) =>
	`${names[scope.kind]}${scope.name === null ? '' : ` ${names[scope.name]}`}`;

module.exports = defineTest({
	description: 'describes the scopes of all constructs that create a scope',
	formats: ['es'],
	options: {
		external: ['external-value']
	},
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
				'function inCaseHelper',
				'class StaticBlockHoisting',
				'block',
				'block',
				'class StaticBlockRedeclaration',
				'block',
				'function shared',
				'class StaticBlockSeparateVars',
				'block',
				'block',
				'function',
				'function multiply',
				'function decorate',
				'class Decorated',
				'function',
				'function readModuleVars',
				'function shadow',
				'function hoisted',
				'function lexical'
			]
		);
		const moduleScope = mainScopes[0];
		assert.deepEqual(
			moduleScope.variables.map(name => names[name]),
			[
				'externalValue',
				'moduleVar',
				'counters',
				'Counter',
				'exercise',
				'inCaseHelper',
				'StaticBlockHoisting',
				'StaticBlockRedeclaration',
				'StaticBlockSeparateVars',
				'arrowWithDefault',
				'factorial',
				'decorate',
				'Decorated',
				'readModuleVars',
				'lateModuleVar',
				'shadowedName',
				'hoistedName',
				'lexicalName'
			]
		);
		const catchScope = flattenedScopes.find(scope => names[scope.kind] === 'catch');
		assert.deepEqual(
			catchScope.variables.map(name => names[name]),
			['error']
		);
		const exerciseScope = flattenedScopes.find(
			scope => names[scope.kind] === 'function' && names[scope.name] === 'exercise'
		);
		assert.deepEqual(
			exerciseScope.variables.map(name => names[name]),
			['iterable', 'classExpression', 'status']
		);
		// A name declared in several owned scopes is bound to the innermost declaration
		// but ordered by the position of its first declaration.
		for (const [scopeName, variableNames] of [
			['shadow', ['shadow', 'parameter']],
			['hoisted', ['hoisted', 'parameter']],
			['lexical', ['lexical', 'parameter']]
		]) {
			const scope = flattenedScopes.find(({ name }) => names[name] === scopeName);
			assert.deepEqual(
				scope.variables.map(name => names[name]),
				variableNames
			);
		}
		// A static block is a var scope: its var is bound in the static block and not
		// in the class scope, so separate static blocks keep separate bindings.
		const hoistingClassScope = flattenedScopes.find(
			scope => names[scope.name] === 'StaticBlockHoisting'
		);
		assert.deepEqual(
			hoistingClassScope.variables.map(name => names[name]),
			[]
		);
		const hoistingStaticBlockScope = flattenedScopes.find(scope => scope.start.line === 58);
		assert.equal(names[hoistingStaticBlockScope.kind], 'block');
		assert.deepEqual(
			hoistingStaticBlockScope.variables.map(name => names[name]),
			['hoistedInStaticBlock']
		);
		const redeclarationStaticBlockScope = flattenedScopes.find(scope => scope.start.line === 67);
		assert.equal(names[redeclarationStaticBlockScope.kind], 'block');
		assert.deepEqual(
			redeclarationStaticBlockScope.variables.map(name => names[name]),
			['shared']
		);
		// Two static blocks of one class each own their var of the same name, so
		// both static block scopes declare it and the class scope stays empty.
		const separateVariablesClassScope = flattenedScopes.find(
			scope => names[scope.name] === 'StaticBlockSeparateVars'
		);
		assert.deepEqual(
			separateVariablesClassScope.variables.map(name => names[name]),
			[]
		);
		assert.deepEqual(
			separateVariablesClassScope.children.map(scope => [
				names[scope.kind],
				scope.variables.map(name => names[name])
			]),
			[
				['block', ['separate']],
				['block', ['separate']]
			]
		);
		// The scope of a switch statement starts after its discriminant, which is evaluated
		// in the surrounding scope.
		const switchScope = flattenedScopes.find(scope => scope.start.line === 44);
		assert.equal(names[switchScope.kind], 'block');
		assert.equal(switchScope.start.column, 15);
		assert.equal(switchScope.end.line, 49);
	}
});
