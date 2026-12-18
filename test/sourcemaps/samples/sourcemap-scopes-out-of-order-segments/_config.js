const assert = require('node:assert/strict');
const {
	decodeScopes,
	flattenScopes,
	getContainingChain
} = require('../../../helpers/decodedScopes.js');

module.exports = defineTest({
	description: 'orders the out-of-order segments of a render chunk map by their generated column',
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
						// The segments of the first line are listed with the generated columns 0, 4 and
						// 2, so the segment that maps into the function comes last even though it
						// describes the position before column 4.
						mappings[0] = [
							[0, 0, lastLine, 0],
							[4, 0, lastLine, 0],
							[2, 0, bodyLine, 0]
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

		const emittedFirstLineSegments = map.mappings.split(';')[0].split(',');
		assert.equal(emittedFirstLineSegments.length, 3);

		const { generatedRanges, names, originalScopes } = decodeScopes(map);
		const flattenedScopes = originalScopes.map(flattenScopes);
		const getScope = range => flattenedScopes[range.definition.source][range.definition.scope];

		assert.equal(generatedRanges.length, 1);
		const [moduleRange] = generatedRanges;
		assert.equal(names[getScope(moduleRange).kind], 'module');

		// Using the segments in the order of their generated column lets the function range start at
		// column 2 and the module range resume at column 4. Dropping the segment would leave the
		// function without a range before the body line, and using the segments as listed would end
		// the function range before it starts.
		assert.equal(moduleRange.children.length, 2);
		const [firstFunctionRange, secondFunctionRange] = moduleRange.children;
		assert.equal(names[getScope(firstFunctionRange).kind], 'function');
		assert.deepEqual(firstFunctionRange.start, { column: 2, line: 0 });
		assert.deepEqual(firstFunctionRange.end, { column: 4, line: 0 });
		assert.deepEqual(secondFunctionRange.start, { column: 0, line: bodyLine });
		assert.equal(getScope(secondFunctionRange), getScope(firstFunctionRange));

		const bodyChain = getContainingChain(generatedRanges, { column: 0, line: bodyLine });
		assert.equal(bodyChain.length, 2);
		assert.equal(bodyChain[1], secondFunctionRange);
	}
});
