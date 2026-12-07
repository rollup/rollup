const assert = require('node:assert/strict');
const {
	decodeScopes,
	flattenScopes,
	getContainingChain
} = require('../../../helpers/decodedScopes.js');

module.exports = defineTest({
	description:
		'drops the out-of-order segments of a render chunk map instead of ending a range before it starts',
	formats: ['es'],
	options: {
		output: {
			plugins: [
				{
					name: 'out-of-order-segments',
					renderChunk(code) {
						const lines = code.split('\n');
						const bodyLine = lines.findIndex(line => line.includes('value * 2'));
						const lastLine = lines.findIndex(line => line.startsWith('console.log'));
						const mappings = lines.map((line, lineIndex) => (line ? [[0, 0, lineIndex, 0]] : []));
						// The segments of the first line have the generated columns 0, 4 and 2: the
						// one that maps into the function comes before the one that maps to the
						// module scope.
						mappings[0] = [
							[0, 0, lastLine, 0],
							[4, 0, bodyLine, 0],
							[2, 0, lastLine, 0]
						];
						return {
							code,
							map: { mappings, names: [], sources: ['main.js'], version: 3 }
						};
					}
				}
			]
		}
	},
	test(code, map) {
		const lines = code.split('\n');
		const bodyLine = lines.findIndex(line => line.includes('value * 2'));

		// All three segments of the plugin reach the final map.
		assert.equal(map.mappings.split(';')[0].split(',').length, 3);

		const { generatedRanges, names, originalScopes } = decodeScopes(map);
		const flattenedScopes = originalScopes.map(flattenScopes);
		const getScope = range => flattenedScopes[range.definition.source][range.definition.scope];

		assert.equal(generatedRanges.length, 1);
		const [moduleRange] = generatedRanges;
		assert.equal(names[getScope(moduleRange).kind], 'module');

		// Processing the segment at column 2 after the one at column 4 would end the function range
		// before it starts, so the segment is dropped and the function range starts at column 4
		// without a sibling.
		assert.equal(moduleRange.children.length, 1);
		const [functionRange] = moduleRange.children;
		assert.equal(names[getScope(functionRange).kind], 'function');
		assert.deepEqual(functionRange.start, { column: 4, line: 0 });

		const bodyChain = getContainingChain(generatedRanges, { column: 0, line: bodyLine });
		assert.equal(bodyChain.length, 2);
		assert.equal(bodyChain[1], functionRange);
	}
});
