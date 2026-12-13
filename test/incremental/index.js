const assert = require('node:assert');
/**
 * @type {import('../../src/rollup/types')} Rollup
 */
const rollup = require('../../dist/rollup');
const { executeBundle, getBundleCode, getObject } = require('../testHelpers.js');

describe('incremental', () => {
	let resolveIdCalls;
	let transformCalls;
	let modules;

	const plugin = {
		resolveId: id => {
			resolveIdCalls++;
			return id === 'external' ? false : id;
		},

		load: id => modules[id],

		transform: code => {
			transformCalls++;
			return code;
		}
	};

	beforeEach(() => {
		resolveIdCalls = 0;
		transformCalls = 0;

		modules = {
			entry: `import foo from 'foo'; export default foo;`,
			foo: `export default 42`,
			bar: `export default 21`
		};
	});

	it('does not resolve ids and transforms in the second time', async () => {
		const firstBundle = await rollup.rollup({
			input: 'entry',
			plugins: [plugin]
		});
		assert.strictEqual(resolveIdCalls, 2);
		assert.strictEqual(transformCalls, 2);

		const secondBundle = await rollup.rollup({
			input: 'entry',
			plugins: [plugin],
			cache: firstBundle
		});
		assert.strictEqual(resolveIdCalls, 3); // +1 for entry point which is resolved every time
		assert.strictEqual(transformCalls, 2);

		const result = await executeBundle(secondBundle);
		assert.strictEqual(result, 42);
	});

	describe('cached external decisions', () => {
		const build = async (externalOption, previousCache, resolver = plugin) => {
			const bundle = await rollup.rollup({
				cache: previousCache,
				external: externalOption,
				input: 'entry',
				plugins: [resolver]
			});
			const {
				output: [chunk]
			} = await bundle.generate({ format: 'es', inlineDynamicImports: true });
			return { cache: bundle.cache, imports: [...chunk.imports, ...chunk.dynamicImports] };
		};

		for (const dynamic of [false, true]) {
			for (const resolved of [false, true]) {
				it(`updates ${dynamic ? 'dynamic' : 'static'} imports when external changes ${resolved ? 'after' : 'before'} resolution`, async () => {
					modules.entry = dynamic
						? "export const load = () => import('alias');"
						: "export { default } from 'alias';";
					const resolver = {
						...plugin,
						resolveId: id => (id === 'alias' ? 'foo' : id)
					};
					const external = resolved
						? (id, _importer, isResolved) => isResolved && id === 'foo'
						: ['alias'];
					const first = await build(external, undefined, resolver);
					const second = await build([], JSON.parse(JSON.stringify(first.cache)), resolver);
					const third = await build(external, second.cache, resolver);

					assert.deepStrictEqual(first.imports, [resolved ? 'foo' : 'alias']);
					assert.deepStrictEqual(second.imports, []);
					assert.deepStrictEqual(third.imports, first.imports);
					assert.strictEqual(transformCalls, 2);
				});
			}
		}

		it('keeps unchanged plugin resolutions and allows reuse of the original cache', async () => {
			modules.entry = "import 'external'; import 'foo'; import 'bar';";
			modules.foo = "console.log('foo');";
			modules.bar = "console.log('bar');";
			const first = await build(['foo']);
			assert.strictEqual(resolveIdCalls, 3);
			const second = await build([], first.cache);
			assert.deepStrictEqual(second.imports, ['external']);
			assert.strictEqual(resolveIdCalls, 5);
			const reused = await build(['foo'], first.cache);
			assert.deepStrictEqual(reused.imports, ['external', 'foo']);
			assert.strictEqual(resolveIdCalls, 6);
		});

		it('keeps unresolved imports external without repeating warnings', async () => {
			const warnings = [];
			const options = {
				input: 'entry',
				onwarn: warning => warnings.push(warning.code),
				plugins: [
					{
						...plugin,
						resolveId(id) {
							resolveIdCalls++;
							return id === 'entry' ? id : null;
						}
					}
				]
			};
			const first = await rollup.rollup(options);
			const second = await rollup.rollup({ ...options, cache: first.cache });
			const {
				output: [chunk]
			} = await second.generate({ format: 'es' });

			assert.deepStrictEqual(chunk.imports, ['foo']);
			assert.deepStrictEqual(warnings, ['UNRESOLVED_IMPORT']);
			assert.strictEqual(resolveIdCalls, 3);
		});

		it('checks cached imports only after resolveDynamicImport defers to resolveId', async () => {
			modules.entry = "export const load = () => import('foo');";
			const first = await build([]);
			const second = await build(
				id => {
					assert.notStrictEqual(id, 'foo');
					return false;
				},
				first.cache,
				{ ...plugin, resolveDynamicImport: () => ({ id: 'bar', external: true }) }
			);
			assert.deepStrictEqual(second.imports, ['bar']);
		});

		it('does not treat inherited properties as matches after serializing a cache', async () => {
			modules.entry = "import 'foo'; export { default } from 'constructor';";
			modules.constructor = 'export default 1;';
			const first = await build(['foo']);
			const second = await build(
				id => id.startsWith('foo'),
				JSON.parse(JSON.stringify(first.cache))
			);
			assert.deepStrictEqual(second.imports, ['foo']);
		});

		it('checks the source and importer passed to this.resolve in both directions', async () => {
			modules.entry = "export { default } from 'alias';";
			const resolver = {
				...plugin,
				resolveId(id) {
					return id === 'alias' ? this.resolve('foo', 'other', { skipSelf: false }) : id;
				}
			};
			const external = (id, importer, resolved) =>
				!resolved && id === 'foo' && importer === 'other';
			const first = await build(external, undefined, resolver);
			const second = await build([], first.cache, resolver);
			const third = await build(external, second.cache, resolver);
			assert.deepStrictEqual(first.imports, ['foo']);
			assert.deepStrictEqual(second.imports, []);
			assert.deepStrictEqual(third.imports, first.imports);
		});
	});

	describe('load sourcemap cache', () => {
		const code = 'export default 42;\n';
		const loadMap = {
			mappings: 'AAAAA',
			names: ['original'],
			sources: ['source.js'],
			sourcesContent: [code],
			version: 3
		};
		const indexedMap = map => ({
			sections: [{ map, offset: { column: 0, line: 0 } }],
			version: 3
		});
		const transformWithMap = code => ({
			code,
			map: { mappings: 'AAAA', names: [], sources: ['entry'], version: 3 }
		});
		const getSourcemap = async bundle => {
			const {
				output: [{ map }]
			} = await bundle.generate({ format: 'es', sourcemap: true });
			return map;
		};
		const trackMappingsReads = maps => {
			const mappingsReads = maps.map(() => 0);
			for (const [index, map] of maps.entries()) {
				const { get } = Object.getOwnPropertyDescriptor(map, 'mappings');
				Object.defineProperty(map, 'mappings', {
					get() {
						mappingsReads[index]++;
						return get.call(this);
					}
				});
			}
			return mappingsReads;
		};

		it('does not decode the sourcemaps of cached modules', async () => {
			modules.entry = "import foo from 'foo'; export default foo + 1;";
			modules.foo = { code, map: loadMap };
			const options = {
				input: 'entry',
				plugins: [{ ...plugin, transform: transformWithMap }]
			};
			const { cache } = await rollup.rollup(options);
			// Return the same lazy map from load so we can track reads during the rebuild.
			modules.foo.map = cache.modules.find(({ id }) => id === 'foo').originalSourcemap;
			const mappingsReads = trackMappingsReads([
				modules.foo.map,
				...cache.modules.flatMap(module => module.sourcemapChain)
			]);

			const cachedBundle = await rollup.rollup({ ...options, cache });
			assert.deepStrictEqual(mappingsReads, [0, 0, 0]);
			const cachedMap = await getSourcemap(cachedBundle);
			assert.ok(mappingsReads.every(reads => reads > 0));
			const uncachedMap = await getSourcemap(await rollup.rollup(options));
			assert.strictEqual(cachedMap.toString(), uncachedMap.toString());
		});

		it('keeps cached load and transform mappings lazy when a transform reads the load map', async () => {
			const options = {
				input: 'entry',
				plugins: [
					{
						resolveId: id => id,
						load: () => ({ code, map: loadMap }),
						transform(code) {
							transformCalls++;
							this.getCombinedSourcemap();
							return transformWithMap(code);
						}
					}
				]
			};
			const { cache } = await rollup.rollup(options);
			const [{ originalSourcemap, sourcemapChain }] = cache.modules;
			const mappingsReads = trackMappingsReads([originalSourcemap, ...sourcemapChain]);

			const cachedBundle = await rollup.rollup({ ...options, cache });
			assert.strictEqual(transformCalls, 1);
			assert.deepStrictEqual(mappingsReads, [0, 0]);
			const cachedMap = await getSourcemap(cachedBundle);
			assert.ok(mappingsReads[0] > 0, 'load map');
			assert.ok(mappingsReads[1] > 0, 'transform map');

			const jsonCachedBundle = await rollup.rollup({
				...options,
				cache: JSON.parse(JSON.stringify(cache))
			});
			assert.strictEqual(transformCalls, 1);
			const jsonCachedMap = await getSourcemap(jsonCachedBundle);
			const uncachedMap = await getSourcemap(await rollup.rollup(options));
			assert.strictEqual(cachedMap.toString(), uncachedMap.toString());
			assert.strictEqual(jsonCachedMap.toString(), uncachedMap.toString());
		});

		const missingContent = [undefined];
		missingContent.length = 2;
		const mapWithMissingContent = {
			...loadMap,
			sources: ['a.js', 'b.js'],
			sourcesContent: missingContent
		};
		for (const [description, firstMap, nextMap, expectedTransformCalls] of [
			['reuses the cache for a JSON string map', loadMap, JSON.stringify(loadMap), 1],
			['reuses the cache when an absent map becomes null', undefined, null, 1],
			['reuses the cache for empty mappings', { mappings: '' }, { mappings: '' }, 1],
			[
				'reuses the cache for undefined and sparse source contents after a JSON round trip',
				mapWithMissingContent,
				mapWithMissingContent,
				1
			],
			[
				'invalidates the cache when missing source content becomes an empty string',
				{ ...loadMap, sourcesContent: [null] },
				{ ...loadMap, sourcesContent: [''] },
				2
			],
			[
				'invalidates the cache when source contents are added',
				{ ...loadMap, sourcesContent: undefined },
				loadMap,
				2
			],
			['reuses the cache for an equivalent indexed map', loadMap, indexedMap(loadMap), 1],
			[
				'reuses the cache when only unused sourcemap fields change',
				loadMap,
				{
					...loadMap,
					debugId: 'debug',
					file: 'output.js',
					rangeMappings: 'A',
					version: 2,
					x_google_ignoreList: [0]
				},
				1
			],
			['invalidates the cache when a map is added', null, loadMap, 2],
			['invalidates the cache when a map is removed', loadMap, undefined, 2],
			['invalidates the cache when mappings change', loadMap, { ...loadMap, mappings: 'AAACA' }, 2],
			['invalidates the cache when names change', loadMap, { ...loadMap, names: ['renamed'] }, 2],
			[
				'invalidates the cache when sourceRoot changes',
				loadMap,
				{ ...loadMap, sourceRoot: 'src' },
				2
			],
			[
				'invalidates the cache when sourcesContent changes',
				loadMap,
				{ ...loadMap, sourcesContent: [code + '// updated\n'] },
				2
			],
			[
				'invalidates the cache when sources change',
				loadMap,
				{ ...loadMap, sources: ['other.js'] },
				2
			],
			[
				'invalidates the cache when an indexed section changes',
				indexedMap(loadMap),
				indexedMap({ ...loadMap, sources: ['other.js'] }),
				2
			]
		]) {
			it(description, async () => {
				let map = firstMap;
				const options = {
					input: 'entry',
					plugins: [
						{
							resolveId: id => id,
							load: () => ({ code, map }),
							transform() {
								transformCalls++;
								this.getCombinedSourcemap();
							}
						}
					]
				};
				const firstBundle = await rollup.rollup(options);
				map = nextMap;
				const rebuiltBundle = await rollup.rollup({
					...options,
					cache: { modules: JSON.parse(JSON.stringify(firstBundle.cache.modules)) }
				});
				assert.strictEqual(transformCalls, expectedTransformCalls);

				const initialMap = await getSourcemap(firstBundle);
				const rebuiltMap = await getSourcemap(rebuiltBundle);
				if (expectedTransformCalls === 1) {
					assert.strictEqual(rebuiltMap.toString(), initialMap.toString());
				} else {
					const uncachedMap = await getSourcemap(await rollup.rollup(options));
					assert.notStrictEqual(rebuiltMap.toString(), initialMap.toString());
					assert.strictEqual(rebuiltMap.toString(), uncachedMap.toString());
				}
			});
		}

		it('reuses a JSON-round-tripped cache after combining maps with a string load result', async () => {
			const options = {
				input: 'entry',
				plugins: [
					{ resolveId: id => id, load: () => code, transform: transformWithMap },
					{
						transform() {
							transformCalls++;
							this.getCombinedSourcemap();
						}
					}
				]
			};
			const firstBundle = await rollup.rollup(options);
			const cachedBundle = await rollup.rollup({
				...options,
				cache: { modules: JSON.parse(JSON.stringify(firstBundle.cache.modules)) }
			});
			assert.strictEqual(transformCalls, 1);
			const firstMap = await getSourcemap(firstBundle);
			const cachedMap = await getSourcemap(cachedBundle);
			assert.strictEqual(cachedMap.toString(), firstMap.toString());
		});

		it('rebuilds a cached module whose old sourcemap may already be combined', async () => {
			let map = loadMap;
			const options = {
				input: 'entry',
				plugins: [
					{ resolveId: id => id, load: () => ({ code, map }), transform: transformWithMap },
					{
						transform() {
							transformCalls++;
							this.getCombinedSourcemap();
						}
					}
				]
			};
			const firstBundle = await rollup.rollup(options);
			const cache = { modules: JSON.parse(JSON.stringify(firstBundle.cache.modules)) };
			const [cachedModule] = cache.modules;
			delete cachedModule.loadSourcemap;
			map = cachedModule.originalSourcemap;
			const rebuiltBundle = await rollup.rollup({ ...options, cache });
			assert.strictEqual(transformCalls, 2);
			await rollup.rollup({
				...options,
				cache: { modules: JSON.parse(JSON.stringify(rebuiltBundle.cache.modules)) }
			});
			assert.strictEqual(transformCalls, 2);
		});

		it('updates a changed indexed load map without rerunning a transform that did not read it', async () => {
			let sourceContent = code;
			let sectionReads = 0;
			const options = {
				input: 'entry',
				plugins: [
					{
						resolveId: id => id,
						load: () => ({
							code,
							map: {
								version: 3,
								get sections() {
									sectionReads++;
									return indexedMap({ ...loadMap, sourcesContent: [sourceContent] }).sections;
								}
							}
						}),
						transform(code) {
							transformCalls++;
							return transformWithMap(code);
						}
					}
				]
			};
			const firstBundle = await rollup.rollup(options);
			sourceContent += '// updated\n';
			sectionReads = 0;
			const rebuiltBundle = await rollup.rollup({
				...options,
				cache: { modules: JSON.parse(JSON.stringify(firstBundle.cache.modules)) }
			});
			assert.strictEqual(transformCalls, 1);
			assert.strictEqual(sectionReads, 1);
			assert.deepStrictEqual((await getSourcemap(rebuiltBundle)).sourcesContent, [sourceContent]);
			const uncachedBundle = await rollup.rollup(options);
			assert.strictEqual(
				(await getSourcemap(rebuiltBundle)).toString(),
				(await getSourcemap(uncachedBundle)).toString()
			);
		});

		it('applies load metadata before reading the map for an uncached module', async () => {
			const bundle = await rollup.rollup({
				input: 'entry',
				plugins: [
					{
						resolveId: id => id,
						load(id) {
							const { getModuleInfo } = this;
							return {
								code,
								meta: { sourceContent: code },
								get map() {
									return { ...loadMap, sourcesContent: [getModuleInfo(id).meta.sourceContent] };
								}
							};
						}
					}
				]
			});
			assert.deepStrictEqual((await getSourcemap(bundle)).sourcesContent, [code]);
		});

		it('recomputes the combined sourcemap when the load map changes', async () => {
			const map = { ...loadMap, sourcesContent: [code] };
			const seenSourcesContent = [];
			const options = {
				input: 'entry',
				plugins: [
					{
						resolveId: id => id,
						load: () => ({ code, map }),
						transform: transformWithMap
					},
					{
						transform() {
							seenSourcesContent.push(this.getCombinedSourcemap().sourcesContent[0]);
						}
					}
				]
			};
			const firstBundle = await rollup.rollup(options);
			await rollup.rollup({
				...options,
				cache: JSON.parse(JSON.stringify(firstBundle.cache))
			});
			assert.deepStrictEqual(seenSourcesContent, [code]);

			const sourceContent = (map.sourcesContent[0] += '// updated\n');
			const rebuiltBundle = await rollup.rollup({ ...options, cache: firstBundle });
			assert.deepStrictEqual(seenSourcesContent, [code, sourceContent]);
			assert.deepStrictEqual((await getSourcemap(rebuiltBundle)).sourcesContent, [sourceContent]);
		});
	});

	it('updates shared sourcemap sourcesContent across modules when only one module code changes', async () => {
		let scriptCode = 'export const a = 1;';
		const templateCode = 'export const b = 2;';
		const getVueSource = () => `<script>${scriptCode}</script>\n<template>1</template>\n`;
		const sharedSourcemapPlugin = {
			resolveId: id => id,
			load: id => {
				if (id === 'entry') {
					return "export { a } from 'comp?script';\nexport { b } from 'comp?template';\n";
				}
				const vueSource = getVueSource();
				if (id === 'comp?script') {
					return {
						code: scriptCode,
						map: {
							mappings: 'AAAA',
							names: [],
							sources: ['comp.vue'],
							sourcesContent: [vueSource],
							version: 3
						}
					};
				}
				if (id === 'comp?template') {
					return {
						code: templateCode,
						map: {
							mappings: 'AACA',
							names: [],
							sources: ['comp.vue'],
							sourcesContent: [vueSource],
							version: 3
						}
					};
				}
				return null;
			}
		};

		const firstBundle = await rollup.rollup({
			input: 'entry',
			plugins: [sharedSourcemapPlugin]
		});
		await firstBundle.generate({ format: 'es', sourcemap: true });

		// Only scriptCode changes; templateCode is unchanged, so comp?template only changes sourcesContent
		scriptCode = 'export const a = 2;';
		const secondBundle = await rollup.rollup({
			input: 'entry',
			plugins: [sharedSourcemapPlugin],
			cache: firstBundle
		});
		const {
			output: [{ map }]
		} = await secondBundle.generate({ format: 'es', sourcemap: true });
		assert.deepStrictEqual(map.sourcesContent, [getVueSource()]);
	});

	it('does not resolve dynamic ids and transforms in the second time', () => {
		modules = {
			entry: `export default import('foo');`,
			foo: `export default 42`
		};
		return rollup
			.rollup({
				input: 'entry',
				plugins: [plugin]
			})
			.then(bundle => {
				assert.strictEqual(resolveIdCalls, 2);
				assert.strictEqual(transformCalls, 2);
				return rollup.rollup({
					input: 'entry',
					plugins: [plugin],
					cache: bundle
				});
			})
			.then(() => {
				assert.strictEqual(resolveIdCalls, 3); // +1 for entry point which is resolved every time
				assert.strictEqual(transformCalls, 2);
			});
	});

	it('transforms modified sources', () => {
		let cache;

		return rollup
			.rollup({
				input: 'entry',
				plugins: [plugin]
			})
			.then(bundle => {
				assert.strictEqual(transformCalls, 2);

				return executeBundle(bundle).then(result => {
					assert.strictEqual(result, 42);

					modules.foo = `export default 43`;
					cache = bundle.cache;
				});
			})
			.then(() =>
				rollup.rollup({
					input: 'entry',
					plugins: [plugin],
					cache
				})
			)
			.then(bundle => {
				assert.strictEqual(transformCalls, 3);

				return executeBundle(bundle);
			})
			.then(result => {
				assert.strictEqual(result, 43);
			});
	});

	it('resolves id of new imports', () => {
		let cache;

		return rollup
			.rollup({
				input: 'entry',
				plugins: [plugin]
			})
			.then(bundle => {
				assert.strictEqual(resolveIdCalls, 2);

				return executeBundle(bundle).then(result => {
					assert.strictEqual(result, 42);

					modules.entry = `import bar from 'bar'; export default bar;`;
					cache = bundle.cache;
				});
			})
			.then(() =>
				rollup.rollup({
					input: 'entry',
					plugins: [plugin],
					cache
				})
			)
			.then(bundle => {
				assert.strictEqual(resolveIdCalls, 4);

				return executeBundle(bundle);
			})
			.then(result => {
				assert.strictEqual(result, 21);
			});
	});

	it('respects externals from resolveId', () => {
		let cache;
		modules.foo = `import p from 'external'; export default p;`;

		const require = id => id === 'external' && 43;

		return rollup
			.rollup({
				input: 'entry',
				plugins: [plugin]
			})
			.then(bundle => {
				assert.strictEqual(resolveIdCalls, 3);

				return executeBundle(bundle, require).then(result => {
					assert.strictEqual(result, 43);
					cache = bundle.cache;
				});
			})
			.then(() =>
				rollup.rollup({
					input: 'entry',
					plugins: [plugin],
					cache
				})
			)
			.then(bundle => {
				assert.strictEqual(resolveIdCalls, 4);

				return executeBundle(bundle, require);
			})
			.then(result => {
				assert.strictEqual(result, 43);
			});
	});

	it('deconflicts variables again if needed', async () => {
		modules.entry = `import value from 'foo'; const test = 'main'; export default test + value;`;
		modules.foo = `const otherTest = 'foo'; export default otherTest;`;
		const firstBundle = await rollup.rollup({
			input: 'entry',
			plugins: [plugin]
		});
		assert.strictEqual(await executeBundle(firstBundle), 'mainfoo');

		// Now we introduce a name conflict
		modules.foo = `const test = 'foo'; export default test;`;
		const secondBundle = await rollup.rollup({
			input: 'entry',
			plugins: [plugin],
			cache: firstBundle
		});
		assert.strictEqual(await executeBundle(secondBundle), 'mainfoo');
	});

	it('consistently deconflicts default exports', async () => {
		modules.entry = `export default 2; const entry = 1; console.log(entry);`;
		const firstBundle = await rollup.rollup({
			input: 'entry',
			plugins: [plugin]
		});
		const firstCode = await getBundleCode(firstBundle);
		assert.strictEqual(
			firstCode,
			'var entry_default = 2; const entry = 1; console.log(entry);\n\nexport { entry_default as default };\n',
			'first'
		);

		const secondBundle = await rollup.rollup({
			input: 'entry',
			plugins: [plugin],
			cache: firstBundle
		});
		assert.strictEqual(await getBundleCode(secondBundle), firstCode, 'second');
	});

	it('uses consistent variable names between formats', async () => {
		modules.entry = `{
  const _interopDefault = 1;
  const _interopNamespace = 1;
  const module = 1;
  const require = 1;
  const exports = 1;
  const document = 1;
  const URL = 1;
  console.log(_interopDefault, _interopNamespace, module, require, exports, document, URL, import.meta.url);
  import('external').then(console.log);
}`;
		const FORMATS = ['amd', 'cjs', 'system', 'es', 'iife', 'umd'];
		for (const targetFormat of FORMATS) {
			const initialCode = await getBundleCode(
				await rollup.rollup({
					input: 'entry',
					plugins: [plugin]
				}),
				{ format: targetFormat }
			);
			for (const otherFormat of FORMATS) {
				const firstBundle = await rollup.rollup({
					input: 'entry',
					plugins: [plugin]
				});
				await getBundleCode(firstBundle, { format: otherFormat });
				const secondBundle = await rollup.rollup({
					input: 'entry',
					plugins: [plugin],
					cache: firstBundle
				});
				assert.strictEqual(
					await getBundleCode(secondBundle, { format: targetFormat }),
					initialCode,
					'second'
				);
			}
		}
	});

	it('recovers from errors', () => {
		modules.entry = `import foo from 'foo'; import bar from 'bar'; export default foo + bar;`;

		return rollup
			.rollup({
				input: 'entry',
				plugins: [plugin]
			})
			.then(cache => {
				modules.foo = `var 42 = nope;`;

				return rollup
					.rollup({
						input: 'entry',
						plugins: [plugin],
						cache
					})
					.catch(() => cache);
			})
			.then(cache => {
				modules.foo = `export default 42;`;

				return rollup
					.rollup({
						input: 'entry',
						plugins: [plugin],
						cache
					})
					.then(bundle => executeBundle(bundle))
					.then(result => {
						assert.strictEqual(result, 63);
					});
			});
	});

	it('combines resolvedIds from resolvedExternalIds', () => {
		modules = {
			entry: `import foo from 'foo'; import external from 'external'; console.log(foo(external));`,
			foo: `export default 42`
		};

		return rollup
			.rollup({
				input: 'entry',
				external: ['external'],
				plugins: [plugin]
			})
			.then(bundle => {
				assert.strictEqual(bundle.cache.modules[0].id, 'foo');
				assert.strictEqual(bundle.cache.modules[1].id, 'entry');

				assert.deepEqual(bundle.cache.modules[1].resolvedIds, {
					foo: {
						id: 'foo',
						attributes: {},
						external: false,
						meta: {},
						moduleSideEffects: true,
						resolvedBy: 'at position 1',
						syntheticNamedExports: false
					},
					external: {
						id: 'external',
						attributes: {},
						external: true,
						meta: {},
						moduleSideEffects: true,
						resolvedBy: 'rollup',
						syntheticNamedExports: false
					}
				});
			});
	});

	it('restores module options from cache', async () => {
		let moduleParsedCalls = 0;
		const plugin = {
			name: 'test',
			resolveId(id) {
				resolveIdCalls++;
				return { id, meta: { test: { resolved: id } } };
			},

			load(id) {
				return { code: modules[id], meta: { test: { loaded: id } } };
			},

			transform(code, id) {
				transformCalls++;
				assert.deepStrictEqual(this.getModuleInfo(id).meta, { test: { loaded: id } }, 'transform');
				return { code, meta: { test: { transformed: id } } };
			},

			moduleParsed({ id, meta }) {
				assert.deepStrictEqual(meta, { test: { transformed: id } }, 'moduleParsed');
				moduleParsedCalls++;
			},

			buildEnd() {
				assert.deepStrictEqual(
					getObject([...this.getModuleIds()].map(id => [id, this.getModuleInfo(id).meta])),
					{
						entry: { test: { transformed: 'entry' } },
						foo: { test: { transformed: 'foo' } }
					},
					'buildEnd'
				);
			}
		};

		const bundle = await rollup.rollup({
			input: 'entry',
			plugins: [plugin]
		});
		assert.strictEqual(resolveIdCalls, 2);
		assert.strictEqual(transformCalls, 2);
		assert.strictEqual(moduleParsedCalls, 2);

		await rollup.rollup({
			input: 'entry',
			plugins: [plugin],
			cache: bundle
		});
		assert.strictEqual(resolveIdCalls, 3); // +1 for entry point which is resolved every time
		assert.strictEqual(transformCalls, 2);
		assert.strictEqual(moduleParsedCalls, 4); // should not be cached
	});

	it('makes cached module meta available in shouldTransformCachedModule', async () => {
		modules = {
			entry: `import foo from 'foo'; export default foo;`,
			foo: `export default 42`
		};
		let shouldTransformCachedModuleCalls = 0;

		const metaPlugin = {
			resolveId: id => id,
			load: id => ({ code: modules[id] }),
			shouldTransformCachedModule({ id }) {
				shouldTransformCachedModuleCalls++;
				assert.deepStrictEqual(this.getModuleInfo(id).meta, { transform: { id } });
				return false;
			},
			transform: (code, id) => ({ code, meta: { transform: { id } } })
		};

		const cache = await rollup.rollup({
			input: 'entry',
			plugins: [metaPlugin]
		});

		await rollup.rollup({
			input: 'entry',
			plugins: [metaPlugin],
			cache
		});

		assert.strictEqual(shouldTransformCachedModuleCalls, 2);
	});

	it('keeps meta from the current resolution when reusing a cached module', async () => {
		modules = {
			entry: `import foo from 'foo'; export default foo;`,
			foo: `export default 42`
		};
		let run = 1;
		const metaPlugin = {
			resolveId(id) {
				return { id, meta: { [`resolvedInRun${run}`]: true } };
			},
			load: id => ({ code: modules[id] }),
			transform: (code, id) => ({ code, meta: { transform: { id } } })
		};
		const capturedMeta = {};
		const capturePlugin = {
			name: 'capture',
			moduleParsed({ id, meta }) {
				capturedMeta[id] = { ...meta };
			}
		};

		const cache = await rollup.rollup({
			input: 'entry',
			plugins: [metaPlugin, capturePlugin]
		});

		run = 2;
		await rollup.rollup({
			input: 'entry',
			plugins: [metaPlugin, capturePlugin],
			cache
		});

		assert.deepStrictEqual(capturedMeta, {
			// The entry point is re-resolved each run, so its current meta is merged in
			entry: { resolvedInRun2: true, resolvedInRun1: true, transform: { id: 'entry' } },
			// Dependencies are resolved from cached resolvedIds, so they keep the original meta
			foo: { resolvedInRun1: true, transform: { id: 'foo' } }
		});
	});

	it('restores the current module options when shouldTransformCachedModule triggers a re-transform', async () => {
		modules = {
			entry: `export const foo = 1; export default foo + 1;`
		};
		let run = 1;
		let shouldTransformCachedModuleCalls = 0;
		const optionsPlugin = {
			resolveId(id) {
				return {
					id,
					meta: { [`resolvedInRun${run}`]: true },
					moduleSideEffects: run === 1,
					syntheticNamedExports: run === 1 ? 'foo' : false
				};
			},
			load: id => ({ code: modules[id] }),
			transform(code, id) {
				// During the fresh transform, only the meta of the current resolution is present
				assert.deepStrictEqual(
					this.getModuleInfo(id).meta,
					{ [`resolvedInRun${run}`]: true },
					'transform'
				);
				return { code, meta: { [`transformedInRun${run}`]: true } };
			},
			shouldTransformCachedModule({ id }) {
				shouldTransformCachedModuleCalls++;
				const moduleInfo = this.getModuleInfo(id);
				// While the hook runs, the cached module options are exposed on top of the current ones
				assert.deepStrictEqual(
					moduleInfo.meta,
					{
						resolvedInRun2: true,
						resolvedInRun1: true,
						transformedInRun1: true
					},
					'shouldTransformCachedModule'
				);
				assert.strictEqual(moduleInfo.moduleSideEffects, true);
				assert.strictEqual(moduleInfo.syntheticNamedExports, 'foo');
				return true;
			}
		};
		const capturedInfo = {};
		const capturePlugin = {
			name: 'capture',
			moduleParsed(moduleInfo) {
				capturedInfo[moduleInfo.id] = {
					meta: { ...moduleInfo.meta },
					moduleSideEffects: moduleInfo.moduleSideEffects,
					syntheticNamedExports: moduleInfo.syntheticNamedExports
				};
			}
		};

		const cache = await rollup.rollup({
			input: 'entry',
			plugins: [optionsPlugin, capturePlugin]
		});

		run = 2;
		await rollup.rollup({
			input: 'entry',
			plugins: [optionsPlugin, capturePlugin],
			cache
		});

		assert.strictEqual(shouldTransformCachedModuleCalls, 1);
		assert.deepStrictEqual(capturedInfo, {
			entry: {
				meta: { resolvedInRun2: true, transformedInRun2: true },
				moduleSideEffects: false,
				syntheticNamedExports: false
			}
		});
	});

	it('runs shouldTransformCachedModule when using a cached module', async () => {
		modules = {
			entry: `import foo from 'foo'; export default foo;`,
			foo: `export default import('bar')`,
			bar: `export default 42`
		};
		let shouldTransformCachedModuleCalls = 0;

		const transformPlugin = {
			async shouldTransformCachedModule({ ast, id, meta, resolvedSources, ...other }) {
				shouldTransformCachedModuleCalls++;
				assert.strictEqual(ast.type, 'Program');
				assert.deepStrictEqual(other, {
					attributes: {},
					code: modules[id],
					moduleSideEffects: true,
					syntheticNamedExports: false
				});
				switch (id) {
					case 'foo': {
						assert.deepStrictEqual(meta, { transform: { calls: 1, id } });
						assert.deepStrictEqual(resolvedSources, {
							__proto__: null,
							bar: {
								attributes: {},
								external: false,
								id: 'bar',
								meta: {},
								moduleSideEffects: true,
								resolvedBy: 'at position 1',
								syntheticNamedExports: false
							}
						});
						// we return promises to ensure they are awaited
						return false;
					}
					case 'bar': {
						assert.deepStrictEqual(meta, { transform: { calls: 2, id } });
						assert.deepStrictEqual(resolvedSources, { __proto__: null });
						return false;
					}
					case 'entry': {
						assert.deepStrictEqual(meta, { transform: { calls: 0, id } });
						assert.deepStrictEqual(resolvedSources, {
							__proto__: null,
							foo: {
								attributes: {},
								external: false,
								id: 'foo',
								meta: {},
								moduleSideEffects: true,
								resolvedBy: 'at position 1',
								syntheticNamedExports: false
							}
						});
						return true;
					}
					default: {
						throw new Error(`Unexpected id ${id}.`);
					}
				}
			},
			transform: (code, id) => ({ meta: { transform: { calls: transformCalls, id } } })
		};
		const cache = await rollup.rollup({
			input: 'entry',
			plugins: [transformPlugin, plugin]
		});
		assert.strictEqual(
			shouldTransformCachedModuleCalls,
			0,
			'initial shouldTransformCachedModule calls'
		);
		assert.strictEqual(transformCalls, 3, 'initial transform calls');

		const {
			cache: { modules: cachedModules }
		} = await rollup.rollup({
			input: 'entry',
			plugins: [transformPlugin, plugin],
			cache
		});
		assert.strictEqual(
			shouldTransformCachedModuleCalls,
			3,
			'final shouldTransformCachedModule calls'
		);
		assert.strictEqual(transformCalls, 4, 'final transform calls');
		assert.strictEqual(cachedModules[0].id, 'foo');
		assert.deepStrictEqual(cachedModules[0].meta, { transform: { calls: 1, id: 'foo' } });
		assert.strictEqual(cachedModules[1].id, 'entry');
		assert.deepStrictEqual(cachedModules[1].meta, { transform: { calls: 3, id: 'entry' } });
		assert.strictEqual(cachedModules[2].id, 'bar');
		assert.deepStrictEqual(cachedModules[2].meta, { transform: { calls: 2, id: 'bar' } });
	});
});
