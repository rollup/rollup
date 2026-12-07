const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { decodeScopes } = require('../../../helpers/decodedScopes.js');

const originalCode = readFileSync(join(__dirname, 'main.js'), 'utf8');

const getPosition = offset => {
	const lines = originalCode.slice(0, offset).split('\n');
	return { column: lines[lines.length - 1].length, line: lines.length - 1 };
};

const getPositionAfter = text => getPosition(originalCode.indexOf(text) + text.length);

const isBefore = (position, other) =>
	position.line < other.line || (position.line === other.line && position.column < other.column);

const assertNoScopeStartsBeforeItsParent = scope => {
	for (const child of scope.children) {
		assert.ok(
			!isBefore(child.start, scope.start),
			`the scope at ${child.start.line}:${child.start.column} starts before its parent at ${scope.start.line}:${scope.start.column}`
		);
		assertNoScopeStartsBeforeItsParent(child);
	}
};

module.exports = defineTest({
	description:
		'describes decorators and switch discriminants in the surrounding scope instead of the scope they create',
	formats: ['es'],
	test(code, map) {
		const { names, originalScopes } = decodeScopes(map);
		const [moduleScope] = originalScopes[0];
		assert.equal(names[moduleScope.kind], 'module');
		assertNoScopeStartsBeforeItsParent(moduleScope);

		const classScopes = moduleScope.children.filter(child => names[child.kind] === 'class');
		assert.equal(classScopes.length, 2);
		const [declarationScope, expressionScope] = classScopes;
		assert.equal(names[declarationScope.name], 'Decorated');
		assert.deepEqual(declarationScope.start, getPosition(originalCode.indexOf('class Decorated')));
		assert.deepEqual(expressionScope.start, getPositionAfter('@decorate(() => 2)'));

		const functionScope = moduleScope.children.find(
			child => names[child.kind] === 'function' && names[child.name] === 'choose'
		);
		const switchScope = functionScope.children.find(child => names[child.kind] === 'block');
		assert.deepEqual(switchScope.start, getPositionAfter('check(() => value)'));

		const discriminantScope = functionScope.children.find(
			child => names[child.kind] === 'function'
		);
		assert.deepEqual(discriminantScope.start, getPosition(originalCode.indexOf('() => value')));

		assert.deepEqual(
			switchScope.children.map(child => names[child.kind]),
			['function', 'function']
		);
	}
});
