const assert = require('node:assert/strict');
const { decode } = require('@jridgewell/sourcemap-codec');
const { default: MagicString } = require('magic-string');
const { decodeScopes, flattenScopes } = require('../../../helpers/decodedScopes.js');

const lastLineContent = 'console.log(outer(2));';

module.exports = defineTest({
	description: 'ends a generated range on a CRLF line before the carriage return',
	formats: ['es'],
	options: {
		output: {
			plugins: [
				{
					name: 'crlf-line-endings',
					renderChunk(code) {
						// Only the line terminators change, so the coordinates of the line based map
						// stay valid.
						const map = new MagicString(code).generateMap();
						return { code: code.replace(/\r?\n/g, '\r\n'), map };
					}
				}
			]
		}
	},
	test(code, map) {
		assert.match(code, /\r\n/u);
		const lines = code.split('\n');
		const mappings = decode(map.mappings);
		const lastMappedLine = mappings.findLastIndex(segments => segments.length > 0);
		assert.equal(lines[lastMappedLine], `${lastLineContent}\r`);
		// Apart from the segment at the line start the line is unmapped, so the end of the range
		// can only come from the line length.
		assert.deepEqual(
			mappings[lastMappedLine].map(([generatedColumn]) => generatedColumn),
			[0]
		);

		const { generatedRanges, names, originalScopes } = decodeScopes(map);
		const flattenedScopes = originalScopes.map(flattenScopes);
		const getScope = range => flattenedScopes[range.definition.source][range.definition.scope];

		assert.equal(generatedRanges.length, 1);
		const [moduleRange] = generatedRanges;
		assert.equal(names[getScope(moduleRange).kind], 'module');
		// The range ends after the last character of the line but before the carriage return,
		// counting the carriage return would end it one column later.
		assert.deepEqual(moduleRange.end, { column: lastLineContent.length, line: lastMappedLine });
	}
});
