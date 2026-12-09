const assert = require('node:assert/strict');
const MagicString = require('magic-string').default;
const {
	decodeScopes,
	flattenScopes,
	getContainingChain
} = require('../../../helpers/decodedScopes.js');

module.exports = defineTest({
	description:
		'keeps a function range open across an unmapped line when module code follows on the next line',
	formats: ['es'],
	options: {
		output: {
			plugins: [
				{
					name: 'insert-unmapped-line',
					renderChunk(code) {
						const magicString = new MagicString(code);
						magicString.appendLeft(code.indexOf('console.log(2)'), 'inserted();\n');
						return { code: magicString.toString(), map: magicString.generateMap({ hires: true }) };
					}
				}
			]
		}
	},
	test(code, map) {
		const { generatedRanges, names, originalScopes } = decodeScopes(map);
		// Whether the ranges are well formed is checked by findScopeProblems for every sample.
		// The inserted line has no original position, but the code after it still belongs to the
		// function, so its range must stay open across the gap instead of ending at its start.
		const insertedLine = code
			.split('\n')
			.findIndex(line => line.trimStart().startsWith('inserted();'));
		const containingRange = getContainingChain(generatedRanges, {
			column: 0,
			line: insertedLine
		}).at(-1);
		assert.equal(
			names[flattenScopes(originalScopes[0])[containingRange?.definition.scope]?.kind],
			'function'
		);
	}
});
