const assert = require('node:assert/strict');
const { decode, encode } = require('@jridgewell/sourcemap-codec');
const { SourceMapConsumer } = require('source-map');
const getLocation = require('../../getLocation');

module.exports = defineTest({
	description: 'maps unedited code at word boundaries when a plugin edits code it did not parse',
	formats: ['es'],
	options: {
		plugins: [
			{
				name: 'word-boundary-code-editor',
				transform(code) {
					const codeEditor = this.createCodeEditor(code);
					const map = codeEditor.generateMap();
					assert.equal(map.scopes, undefined);
					// The tab, "return", the space, "rocket" and the semicolon are mapped
					assert.deepEqual(
						decode(map.mappings)[2].map(([generatedColumn]) => generatedColumn),
						[0, 1, 7, 8, 14]
					);
					// The granularity is fixed, so generic map options cannot make the map sparser
					assert.deepEqual(codeEditor.generateMap({ hires: undefined }).mappings, map.mappings);
					assert.deepEqual(encode(codeEditor.generateDecodedMap().mappings), map.mappings);
					return { code: codeEditor.toString(), map };
				}
			}
		]
	},
	async test(code, map) {
		const consumer = await new SourceMapConsumer(map);
		const originalPosition = consumer.originalPositionFor(
			getLocation(code, code.lastIndexOf('rocket'))
		);
		assert.equal(originalPosition.line, 3);
		assert.equal(originalPosition.column, 8);
	}
});
