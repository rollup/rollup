const assert = require('node:assert/strict');
const { decodeScopes } = require('../../../helpers/decodedScopes.js');

function getModuleIndex(chunk, suffix) {
	const index = chunk.map.sources.findIndex(source => source.endsWith(suffix));
	assert.notStrictEqual(index, -1, `expected ${suffix} in the sources of the bundle map`);
	return index;
}

function getMapFields(map) {
	return { mappings: map.mappings, names: map.names, ranges: map.ranges, scopes: map.scopes };
}

module.exports = defineTest({
	description: 'includes scopes in code editor maps exactly when the map can become the bottom map',
	options: {
		output: { sourcemap: true },
		plugins: [
			{
				name: 'first-transform',
				async transform(code, id) {
					if (id.endsWith('first-parse.js')) {
						const { codeEditor } = this.parse(code, { codeEditor: true });
						const map = codeEditor.generateMap();
						assert.ok('scopes' in map, 'the first transform editor adds scopes by default');
						assert.strictEqual(
							'ranges' in map,
							false,
							'a plugin editor map contains scopes without ranges'
						);
						assert.deepStrictEqual(
							getMapFields(codeEditor.generateMap()),
							getMapFields(map),
							'repeated generateMap calls agree'
						);

						const { codeEditor: walkedEditor } = await this.parseAndWalk(
							code,
							{ Identifier() {} },
							{ codeEditor: true }
						);
						const walkedMap = walkedEditor.generateMap();
						assert.ok(
							'scopes' in walkedMap,
							'the first transform parseAndWalk editor adds scopes by default'
						);
						assert.deepStrictEqual(getMapFields(walkedMap), getMapFields(map));
						return { code: codeEditor.toString(), map };
					}
					if (id.endsWith('null-map.js')) {
						return { code: `${code}\nexport const fromNullMapFirst = 1;\n`, map: null };
					}
					if (id.endsWith('missing-map.js')) {
						return { code: `${code}\nexport const fromMissingMapFirst = 1;\n` };
					}
					if (id.endsWith('explicit-scopes.js')) {
						const { codeEditor } = this.parse(code, { codeEditor: true });
						codeEditor.append('\nfunction fromFirst() { return 1; }\n');
						const map = codeEditor.generateMap();
						assert.ok('scopes' in map, 'the first transform editor adds scopes by default');
						const { codeEditor: autoEditor } = this.parse(code, {
							codeEditor: { scopes: 'auto' }
						});
						assert.ok(
							'scopes' in autoEditor.generateMap(),
							"'auto' resolves to the default in the first transform"
						);
						const { codeEditor: defaultEditor } = this.parse(code, { codeEditor: {} });
						assert.ok(
							'scopes' in defaultEditor.generateMap(),
							'an options object without scopes resolves to the default'
						);
						return { code: codeEditor.toString(), map };
					}
					if (id.endsWith('without-scopes.js')) {
						const { codeEditor } = this.parse(code, { codeEditor: { scopes: false } });
						const map = codeEditor.generateMap();
						assert.strictEqual(
							'scopes' in map,
							false,
							'an explicit false omits scopes in the first transform'
						);
						return { code: codeEditor.toString(), map };
					}
					return null;
				}
			},
			{
				name: 'second-transform',
				async transform(code, id) {
					if (id.endsWith('null-map.js')) {
						const { codeEditor } = await this.parseAndWalk(
							code,
							{ Identifier() {} },
							{ codeEditor: true }
						);
						const map = codeEditor.generateMap();
						assert.ok(
							'scopes' in map,
							'a transform after a "map: null" transform adds scopes by default'
						);
						return { code: codeEditor.toString(), map };
					}
					if (id.endsWith('missing-map.js')) {
						const { codeEditor } = this.parse(code, { codeEditor: true });
						const map = codeEditor.generateMap();
						assert.strictEqual(
							'scopes' in map,
							false,
							'a transform after a missing map omits scopes by default'
						);
						return { code: codeEditor.toString(), map };
					}
					if (id.endsWith('explicit-scopes.js')) {
						const { codeEditor } = this.parse(code, { codeEditor: { scopes: true } });
						const map = codeEditor.generateMap();
						assert.ok(
							'scopes' in map,
							'a later transform map includes explicitly requested scopes'
						);
						return { code: codeEditor.toString(), map };
					}
					return null;
				}
			},
			{
				name: 'other-hooks',
				buildStart() {
					const { codeEditor } = this.parse('const value = 1;\n', { codeEditor: true });
					assert.strictEqual(
						'scopes' in codeEditor.generateMap(),
						false,
						'a buildStart editor omits scopes by default'
					);
					const { codeEditor: emptyEditor } = this.parse('', { codeEditor: { scopes: true } });
					assert.strictEqual(
						'scopes' in emptyEditor.generateMap(),
						false,
						'an empty editor map describes no scopes'
					);
					const { codeEditor: scopedEditor } = this.parse('const value = 1;\n', {
						codeEditor: { scopes: true }
					});
					assert.ok(
						'scopes' in scopedEditor.generateMap(),
						'a buildStart editor adds explicitly requested scopes'
					);
				},
				renderChunk(code) {
					const { codeEditor } = this.parse(code, { codeEditor: true });
					assert.strictEqual(
						'scopes' in codeEditor.generateMap(),
						false,
						'a renderChunk editor omits scopes by default'
					);
					const { codeEditor: scopedEditor } = this.parse(code, { codeEditor: { scopes: true } });
					assert.ok(
						'scopes' in scopedEditor.generateMap(),
						'a renderChunk editor adds explicitly requested scopes'
					);
				}
			},
			{
				name: 'bundle-scopes',
				generateBundle(options, bundle) {
					const chunk = Object.values(bundle).find(file => file.type === 'chunk');
					const firstParseIndex = getModuleIndex(chunk, 'first-parse.js');
					assert.notStrictEqual(chunk.map.scopes[firstParseIndex], null);
					assert.ok(chunk.map.names.includes('firstParse'));
					const { generatedRanges } = decodeScopes(chunk.map);
					const hasRangeFromSource = (ranges, sourceIndex) =>
						ranges.some(
							range =>
								range.definition?.source === sourceIndex ||
								hasRangeFromSource(range.children, sourceIndex)
						);
					assert.ok(
						hasRangeFromSource(generatedRanges, firstParseIndex),
						'the bundle derives ranges from the editor scopes'
					);

					const nullMapIndex = getModuleIndex(chunk, 'null-map.js');
					assert.notStrictEqual(chunk.map.scopes[nullMapIndex], null);
					assert.ok(
						chunk.map.names.includes('fromNullMapFirst'),
						'the scopes of the editor map after a "map: null" transform reach the bundle'
					);

					assert.strictEqual(
						chunk.map.sources.some(source => source.endsWith('missing-map.js')),
						false,
						'a module after a missing map is unmapped and has no scopes in the bundle'
					);

					const explicitScopesIndex = getModuleIndex(chunk, 'explicit-scopes.js');
					assert.notStrictEqual(chunk.map.scopes[explicitScopesIndex], null);
					assert.ok(chunk.map.names.includes('explicitScopes'));
					assert.strictEqual(
						chunk.map.names.includes('fromFirst'),
						false,
						'the bundle keeps the scopes of the earlier map'
					);

					const withoutScopesIndex = getModuleIndex(chunk, 'without-scopes.js');
					assert.strictEqual(
						chunk.map.scopes[withoutScopesIndex],
						null,
						'a first transform with explicit false leaves the bundle without scopes'
					);
				}
			}
		]
	},
	exports(output) {
		assert.deepStrictEqual(output.values, [
			'explicit scopes',
			'first parse',
			'missing map',
			'null map',
			'without scopes'
		]);
	},
	warnings: [
		{
			code: 'SOURCEMAP_BROKEN',
			message:
				"[plugin first-transform] Sourcemap is likely to be incorrect: a plugin (first-transform) was used to transform files, but didn't generate a sourcemap for the transformation. Consult the plugin documentation for help",
			plugin: 'first-transform',
			url: 'https://rollupjs.org/troubleshooting/#warning-sourcemap-is-likely-to-be-incorrect'
		}
	]
});
