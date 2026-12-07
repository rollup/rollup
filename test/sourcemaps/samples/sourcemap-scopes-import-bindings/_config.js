const assert = require('node:assert/strict');
const { decodeScopes } = require('../../../helpers/decodedScopes.js');

const getSourceIndex = (map, fileName) =>
	map.sources.findIndex(source => source.endsWith(`/${fileName}`) || source === fileName);

module.exports = defineTest({
	description: 'binds imported names to the expressions their exports were rendered as',
	formats: ['es', 'cjs'],
	options: { external: ['external'] },
	test(code, map, { format }) {
		const { generatedRanges, names, originalScopes } = decodeScopes(map);
		const moduleScope = originalScopes[getSourceIndex(map, 'main.js')][0];
		assert.deepEqual(
			moduleScope.variables.map(name => names[name]),
			['plus', 'unused', 'ext']
		);

		const mainRange = generatedRanges.find(
			range => range.definition.source === getSourceIndex(map, 'main.js')
		);
		const getBinding = name =>
			mainRange.bindings[moduleScope.variables.findIndex(variable => names[variable] === name)];
		// A renamed import is bound to the name the export was rendered as in the bundle.
		assert.equal(names[getBinding('plus') - 1], 'add');
		// An import that was tree-shaken has no expression that evaluates to it.
		assert.equal(getBinding('unused'), 0);
		assert.equal(names[getBinding('ext') - 1], format === 'cjs' ? 'external.ext' : 'ext');
	}
});
