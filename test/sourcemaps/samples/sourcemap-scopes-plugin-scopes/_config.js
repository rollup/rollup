const assert = require('node:assert/strict');
const { default: MagicString } = require('magic-string');
const { decodeScopes, flattenScopes } = require('../../../helpers/decodedScopes.js');

const getSourceIndex = (map, fileName) =>
	map.sources.findIndex(source => source.endsWith(`/${fileName}`) || source === fileName);

// The module scope spans the whole file, the function scope spans "function double(value) {"
// to the closing brace. Both kinds and the name "double" resolve through the plugin's names.
// The plugin deliberately marks its module scope as a stack frame; Rollup keeps the flags
// of plugin scopes as they are.
const pluginScopes = 'BGAAA,BHAHEC,DG,CCB,CBA';
const pluginNames = ['module', 'function', 'double', 'value'];

module.exports = defineTest({
	description: 'uses the original scopes of a plugin sourcemap',
	formats: ['es'],
	options: {
		plugins: [
			{
				name: 'scope-providing-transform',
				transform(code, id) {
					if (!id.endsWith('transformed.js')) return null;
					const magicString = new MagicString(code);
					magicString.appendLeft(0, '// transformed by a plugin\n');
					const valueExpressionStart = code.indexOf('value * 2');
					magicString.overwrite(
						valueExpressionStart,
						valueExpressionStart + 'value * 2'.length,
						'value * 2 + 0'
					);
					const map = magicString.generateMap({ hires: true });
					map.names = [...pluginNames];
					map.scopes = [pluginScopes];
					return { code: magicString.toString(), map };
				}
			}
		]
	},
	test(code, map) {
		const { generatedRanges, names, originalScopes } = decodeScopes(map);
		assert.ok(code.includes('value * 2 + 0'));
		assert.equal(originalScopes.length, map.sources.length);

		// The plugin map is in the coordinates of the transformed code, which starts one line
		// later than the original, so ranges are placed by the final generated positions.
		assert.equal(code.split('\n')[0], '// transformed by a plugin');
		assert.deepEqual(generatedRanges[0].start, { column: 0, line: 1 });

		const transformedIndex = getSourceIndex(map, 'transformed.js');
		assert.equal(generatedRanges[0].definition.source, transformedIndex);
		const [moduleScope] = originalScopes[transformedIndex];
		assert.equal(names[moduleScope.kind], 'module');
		assert.equal(moduleScope.name, null);
		assert.equal(moduleScope.isStackFrame, true);
		assert.equal(generatedRanges[0].stackFrameType, 'original');
		assert.deepEqual(moduleScope.variables, []);

		const [functionScope] = moduleScope.children;
		assert.equal(names[functionScope.kind], 'function');
		assert.equal(names[functionScope.name], 'double');
		assert.equal(functionScope.isStackFrame, true);
		assert.deepEqual(
			functionScope.variables.map(name => names[name]),
			['value']
		);

		// The plugin's ranges are expressed in the coordinates of its own output, so its
		// variables keep their names but no binding resolves to an expression.
		const transformedRanges = flattenScopes(generatedRanges).filter(
			range => range.definition && range.definition.source === transformedIndex
		);
		assert.ok(transformedRanges.length > 0);
		for (const range of transformedRanges) {
			for (const binding of range.bindings ?? []) {
				assert.equal(binding, 0);
			}
		}

		// Modules without a plugin sourcemap keep the scopes derived from their AST.
		const mainScopes = originalScopes[getSourceIndex(map, 'main.js')];
		assert.equal(names[mainScopes[0].kind], 'module');
	}
});
