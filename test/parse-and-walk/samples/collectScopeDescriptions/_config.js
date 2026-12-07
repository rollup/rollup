const assert = require('node:assert/strict');

const scopeDescriptions = new Set();

const addScopeChain = scope => {
	for (let currentScope = scope; currentScope; currentScope = currentScope.parent) {
		scopeDescriptions.add(currentScope);
	}
};

const getChildren = scope =>
	[...scopeDescriptions]
		.filter(child => child.parent === scope)
		.sort((child, other) => child.start - other.start);

const formatScope = scope =>
	`${scope.kind}${scope.name === null ? '' : ` ${scope.name}`} ${scope.start}-${scope.end}${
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
			parent.start <= scope.start,
			`${formatScope(scope)} starts before its parent ${formatScope(parent)}`
		);
		assert.ok(
			scope.end <= parent.end,
			`${formatScope(scope)} ends after its parent ${formatScope(parent)}`
		);
	}
	const children = getChildren(scope);
	for (const [index, child] of children.entries()) {
		const previousScope = children[index - 1];
		if (previousScope) {
			assert.ok(
				previousScope.end <= child.start,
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
			`module 0-993 [outer, hoisting, withoutIdentifiers, Example, arrow, functionExpression, classExpression, discriminant, decorated, emoji, afterEmoji]
  function outer 0-178 [first, second, inner]
    block 55-93 [blockScoped]
    block 99-132
    catch 133-160 [error]
  function hoisting 180-241 [hoisted]
    block 203-222
  function withoutIdentifiers 243-287
  class Example 289-355
    block 306-353 [staticScoped]
  function 371-393 [parameter]
  function namedFunction 422-481 [namedFunction, argument]
  class NamedClass 507-563 [NamedClass]
    function 533-561
  block 566-617 [index]
    block 606-617
  block 618-652 [item]
    block 642-652
  function 676-687
  block 712-767
    block 725-765 [caseLocal]
  function 778-789
  block 792-824
  function 863-874
  class Decorated 875-919 [Decorated]
    function 901-917
  function afterEmoji 942-992 [argument]`
		);
	}
});
