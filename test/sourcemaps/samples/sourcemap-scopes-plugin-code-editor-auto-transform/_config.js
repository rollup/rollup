const assert = require('node:assert/strict');
const { decodeScopes, flattenScopes } = require('../../decodedScopes.js');

let builds = 0;
let transformCalls = 0;

module.exports = defineTest({
	description:
		'includes the scopes of a code editor map from the first transform by default, also when cached modules are transformed again',
	formats: ['es'],
	options: {
		output: { sourcemapScopes: true },
		plugins: [
			{
				name: 'transform-code-editor',
				shouldTransformCachedModule() {
					return true;
				},
				transform(code, id) {
					if (!id.endsWith('main.js')) return null;
					transformCalls++;
					const { codeEditor } = this.parse(code, { codeEditor: true });
					const map = codeEditor.generateMap();
					assert.ok('scopes' in map, `transform call ${transformCalls} adds scopes by default`);
					return { code: codeEditor.toString(), map };
				}
			}
		]
	},
	test(code, map) {
		builds++;
		assert.strictEqual(transformCalls, builds, 'transform runs again for the build from the cache');
		const { names, originalScopes } = decodeScopes(map);
		assert.ok(code.includes('const firstTransformValue = 42;'));
		const index = map.sources.findIndex(source => source.endsWith('main.js'));
		assert.notStrictEqual(index, -1);
		const variables = flattenScopes(originalScopes[index]).flatMap(scope =>
			scope.variables.map(name => names[name])
		);
		assert.ok(
			variables.includes('firstTransformValue'),
			'the editor map from the first transform provides the scopes of the bundle'
		);
	}
});
