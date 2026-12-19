const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { rollup } = require('../../dist/rollup.js');
const { decodeScopes } = require('../helpers/decodedScopes.js');

const code = readFileSync(
	path.resolve(__dirname, '../sourcemaps/samples/sourcemap-scopes-constructs/main.js'),
	'utf-8'
);

const getVirtualPlugin = () => ({
	load: id => (id === 'main.js' ? code : null),
	name: 'virtual',
	// Anything but the fixture is external, so the fixture's import needs no resolution.
	resolveId: id => (id === 'main.js' ? id : false)
});

const formatScope = (
	{ children, end, isStackFrame, kind, name, start, variables },
	names,
	depth = 0
) =>
	[
		`${'  '.repeat(depth)}${names[kind]}${name === null ? '' : ` ${names[name]}`} ${start.line}:${start.column}-${end.line}:${end.column}${isStackFrame ? ' frame' : ''}${
			variables.length === 0 ? '' : ` [${variables.map(index => names[index]).join(', ')}]`
		}`,
		...children.flatMap(child => formatScope(child, names, depth + 1))
	].join('\n');

const getScopeTree = async plugins => {
	const bundle = await rollup({ input: 'main.js', plugins });
	const { output } = await bundle.generate({ format: 'es', sourcemap: true });
	const [{ map }] = output;
	const { generatedRanges, names, originalScopes } = decodeScopes(map);
	const sourceIndex = map.sources.indexOf('main.js');
	assert.notEqual(sourceIndex, -1);
	return {
		bindings: generatedRanges.flatMap(({ bindings }) => bindings ?? []),
		tree: formatScope(originalScopes[sourceIndex][0], names)
	};
};

describe('scope descriptions', () => {
	it('describes the same scopes from the AST as from a code editor map', async () => {
		const fromAst = await getScopeTree([getVirtualPlugin()]);
		assert.match(fromAst.tree, /^module 0:0-/mu);
		assert.match(fromAst.tree, /\n {2}class Counter/u);
		assert.match(fromAst.tree, /\n {2,}catch/u);
		assert.ok(
			fromAst.bindings.some(binding => binding > 0),
			'expected bindings from the module analysis'
		);
		const fromEditor = await getScopeTree([
			{
				...getVirtualPlugin(),
				transform(code, id) {
					const { codeEditor } = this.parse(code, { codeEditor: true });
					return { code, map: codeEditor.generateMap({ source: id }) };
				}
			}
		]);
		assert.equal(fromAst.tree, fromEditor.tree);
		assert.deepEqual(
			fromEditor.bindings,
			fromEditor.bindings.map(() => 0),
			'expected no bindings for a plugin sourcemap'
		);
	});
});
