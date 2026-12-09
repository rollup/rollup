const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const expectedScopeTree = readFileSync(
	path.join(__dirname, '_expected', 'scope-tree.txt'),
	'utf-8'
).trimEnd();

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
		assert.equal(formatTree(moduleScope), expectedScopeTree);
	}
});
