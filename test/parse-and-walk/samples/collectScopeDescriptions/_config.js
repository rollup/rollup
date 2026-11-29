const assert = require('node:assert/strict');

const scopeDescriptions = new Set();

const addScopeChain = scope => {
	for (let currentScope = scope; currentScope; currentScope = currentScope.parent) {
		scopeDescriptions.add(currentScope);
	}
};

const comparePositions = (position, other) =>
	position.line - other.line || position.column - other.column;

const getChildren = scope =>
	[...scopeDescriptions]
		.filter(child => child.parent === scope)
		.sort((child, other) => comparePositions(child.start, other.start));

const formatPosition = ({ column, line }) => `${line}:${column}`;

const formatScope = scope =>
	`${scope.kind}${scope.name === null ? '' : ` ${scope.name}`} ${formatPosition(scope.start)}-${formatPosition(scope.end)}${
		scope.variables.length === 0 ? '' : ` [${scope.variables.join(', ')}]`
	}`;

const formatTree = (scope, depth = 0) =>
	[
		`${'  '.repeat(depth)}${formatScope(scope)}`,
		...getChildren(scope).flatMap(child => formatTree(child, depth + 1))
	].join('\n');

const checkScope = (scope, parent) => {
	if (parent) {
		assert.ok(
			comparePositions(parent.start, scope.start) <= 0,
			`${formatScope(scope)} starts before its parent ${formatScope(parent)}`
		);
		assert.ok(
			comparePositions(scope.end, parent.end) <= 0,
			`${formatScope(scope)} ends after its parent ${formatScope(parent)}`
		);
	}
	const children = getChildren(scope);
	for (const [index, child] of children.entries()) {
		const previousScope = children[index - 1];
		if (previousScope) {
			assert.ok(
				comparePositions(previousScope.end, child.start) <= 0,
				`${formatScope(previousScope)} and ${formatScope(child)} overlap`
			);
		}
	}
	for (const child of children) {
		checkScope(child, scope);
	}
};

module.exports = defineTest({
	description: 'provides the original scope tree via parseAndWalk',
	parseOptions: { collectScopes: true },
	walk: {
		// Literals also reach scopes that contain no identifiers at all
		Literal(node, { scope }) {
			addScopeChain(scope);
		},
		Identifier(node, { scope }) {
			addScopeChain(scope);
		}
	},
	assertions() {
		const moduleScopes = [...scopeDescriptions].filter(scope => !scope.parent);
		assert.equal(moduleScopes.length, 1);
		const [moduleScope] = moduleScopes;
		for (const scope of scopeDescriptions) {
			checkScope(scope, scope.parent);
		}
		assert.equal(
			formatTree(moduleScope),
			`module 0:0-71:0 [outer, hoisting, withoutIdentifiers, Example, arrow, functionExpression, classExpression, discriminant, decorated, emoji, afterEmoji]
  function outer 0:0-12:1 [first, second, inner]
    block 2:1-5:2 [blockScoped]
    block 6:5-8:2
    catch 8:3-10:2 [error]
  function hoisting 14:0-19:1 [hoisted]
    block 15:1-17:2
  function withoutIdentifiers 21:0-23:1
  class Example 25:0-30:1
    block 26:1-29:2 [staticScoped]
  function 32:14-32:36 [parameter]
  function namedFunction 33:27-35:1 [namedFunction, argument]
  class NamedClass 36:24-40:1 [NamedClass]
    function 37:7-39:2
  block 42:0-44:1 [index]
    block 42:40-44:1
  block 45:0-47:1 [item]
    block 45:24-47:1
  function 49:22-49:33
  block 50:20-55:1
    block 51:9-54:2 [caseLocal]
  function 57:9-57:20
  block 57:23-61:1
  function 64:22-64:33
  class Decorated 64:34-68:1 [Decorated]
    function 65:7-67:2
  function afterEmoji 70:20-70:70 [argument]`
		);
	}
});
