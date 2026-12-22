const assert = require('node:assert');
const path = require('node:path');
const { SourceMapConsumer } = require('source-map');
const rollup = require('../../dist/rollup');
const { decodeScopes, findScopeProblems } = require('../helpers/decodedScopes.js');
const { loader } = require('../testHelpers.js');

describe('in-memory sourcemaps', () => {
	it('generates an in-memory sourcemap', async () => {
		const bundle = await rollup.rollup({
			input: 'main',
			plugins: [loader({ main: `console.log( 42 );` })]
		});
		const {
			output: [generated]
		} = await bundle.generate({
			format: 'cjs',
			sourcemap: true,
			sourcemapFile: path.resolve('bundle.js')
		});
		const smc = await new SourceMapConsumer(generated.map);
		const locator = (await import('locate-character')).getLocator(generated.code, {
			offsetLine: 1
		});
		const loc = smc.originalPositionFor(locator('42')); // 42
		assert.equal(loc.source, 'main');
		assert.equal(loc.line, 1);
		assert.equal(loc.column, 13);
	});

	it('puts sourcemap comments on their own line in compact output', async () => {
		const code = 'console.log(42);';
		const bundle = await rollup.rollup({ input: 'main', plugins: [loader({ main: code })] });
		try {
			const generateCode = async (sourcemap, sourcemapDebugIds = false) => {
				const { output } = await bundle.generate({ compact: true, sourcemap, sourcemapDebugIds });
				return output[0].code;
			};
			assert.equal(await generateCode(true), `${code}\n//# sourceMappingURL=main.js.map\n`);
			assert.ok((await generateCode('inline')).startsWith(`${code}\n//# sourceMappingURL=data:`));
			assert.ok((await generateCode('hidden', true)).startsWith(`${code}\n//# debugId=`));
			assert.equal(await generateCode('hidden'), code);
			assert.equal(await generateCode(false), code);
		} finally {
			await bundle.close();
		}
	});

	it('makes sources and file relative to sourcemapFile when output.file is not set', async () => {
		const bundle = await rollup.rollup({
			input: 'main',
			plugins: [loader({ main: `console.log( 42 );` })]
		});
		const sourcemapFile = path.resolve('nested', 'out', 'bundle.js');
		const {
			output: [generated]
		} = await bundle.generate({
			format: 'cjs',
			sourcemap: true,
			sourcemapFile
		});
		assert.equal(generated.map.file, path.basename(sourcemapFile));
		assert.deepEqual(generated.map.sources, [
			path.relative(path.dirname(sourcemapFile), path.resolve('main')).split(path.sep).join('/')
		]);
	});

	it('fails when two module maps name the same source with different contents', async () => {
		const getMap = sourceContent => ({
			mappings: 'AAAA',
			names: [],
			sources: ['shared.ts'],
			sourcesContent: [sourceContent],
			version: 3
		});
		const bundle = await rollup.rollup({
			input: 'main',
			plugins: [
				{
					name: 'load-maps',
					resolveId: id => id,
					load(id) {
						if (id === 'main') {
							return "import './a';\nimport './b';";
						}
						return { code: `console.log('${id}');`, map: getMap(`${id} content`) };
					}
				}
			]
		});
		await assert.rejects(bundle.generate({ format: 'es', sourcemap: true }), {
			code: 'SOURCEMAP_BROKEN',
			message: /Multiple conflicting contents for sourcemap source .*shared\.ts$/
		});
	});

	it('fills in the contents of a source that the first map does not provide', async () => {
		const getMap = sourceContent => ({
			mappings: 'AAAA',
			names: [],
			sources: ['shared.ts'],
			sourcesContent: [sourceContent],
			version: 3
		});
		const bundle = await rollup.rollup({
			input: 'main',
			plugins: [
				{
					name: 'load-maps',
					resolveId: id => id,
					load(id) {
						if (id === 'main') {
							return "import './a';\nimport './b';";
						}
						return {
							code: `console.log('${id}');`,
							map: getMap(id === 'a' ? null : 'shared content')
						};
					}
				}
			]
		});
		const {
			output: [generated]
		} = await bundle.generate({ format: 'es', sourcemap: true });
		const sharedIndex = generated.map.sources.findIndex(source => source.endsWith('shared.ts'));
		assert.equal(generated.map.sourcesContent[sharedIndex], 'shared content');
	});
});

describe('sourcemap chunk hashes', () => {
	let bundle;

	before(async () => {
		bundle = await rollup.rollup({
			input: 'main',
			plugins: [
				loader({
					main: `export const load = () => import('dynamic');`,
					dynamic: `export const value = 42;`
				})
			]
		});
	});

	after(() => bundle.close());

	for (const sourcemap of [true, 'hidden']) {
		it(`preserves separate maps when normalized sourcemaps collide (${sourcemap})`, async () => {
			const warnings = [];
			const bundle = await rollup.rollup({
				input: ['x', 'y', 'z'],
				onwarn: warning => warnings.push(warning),
				plugins: [
					loader({
						x: `import 'main';`,
						y: `import 'main';`,
						z: `import 'main';`,
						main: `console.log('main');`
					})
				]
			});
			try {
				const { output } = await bundle.generate({
					format: 'es',
					entryFileNames: '[hash].js',
					sourcemap,
					sourcemapFileNames: '[hash].map'
				});
				const chunks = output.filter(file => file.type === 'chunk');
				const maps = output.filter(file => file.type === 'asset');
				assert.equal(chunks.length, 3);
				assert.equal(maps.length, chunks.length);
				assert.equal(new Set(chunks.map(chunk => chunk.sourcemapFileName)).size, chunks.length);
				for (const chunk of chunks) {
					const map = maps.find(map => map.fileName === chunk.sourcemapFileName);
					assert.equal(map.source, chunk.map.toString());
					assert.equal(JSON.parse(map.source).file, chunk.fileName);
					if (sourcemap === true) {
						assert.ok(chunk.code.endsWith(`//# sourceMappingURL=${map.fileName}\n`));
					}
				}
				assert.deepEqual(warnings, []);
			} finally {
				await bundle.close();
			}
		});
	}

	for (const [type, hook] of [
		['asset', 'renderChunk'],
		['asset', 'augmentChunkHash'],
		['prebuilt-chunk', 'augmentChunkHash']
	]) {
		it(`avoids sourcemap collisions with ${type} files emitted in ${hook}, ignoring case`, async () => {
			const warnings = [];
			const bundle = await rollup.rollup({
				input: 'main',
				onwarn: warning => warnings.push(warning),
				plugins: [loader({ main: `console.log(42);` })]
			});
			try {
				const options = {
					format: 'es',
					entryFileNames: '[hash].js',
					sourcemap: true,
					sourcemapFileNames: '[hash].map'
				};
				const { output: original } = await bundle.generate(options);
				const reservedFileName = original[0].sourcemapFileName.toUpperCase();
				const { output } = await bundle.generate({
					...options,
					plugins: [
						{
							[hook]() {
								this.emitFile(
									type === 'asset'
										? { type, fileName: reservedFileName, source: 'original asset' }
										: { type, fileName: reservedFileName, code: 'console.log("original chunk");' }
								);
							}
						}
					]
				});
				const chunk = output.find(file => file.type === 'chunk' && file.isEntry);
				const map = output.find(file => file.fileName === chunk.sourcemapFileName);
				const reservedFile = output.find(file => file.fileName === reservedFileName);
				assert.equal(output.length, 3);
				assert.notEqual(chunk.sourcemapFileName.toLowerCase(), reservedFileName.toLowerCase());
				assert.notEqual(chunk.fileName, original[0].fileName);
				assert.equal(map.source, chunk.map.toString());
				assert.equal(JSON.parse(map.source).file, chunk.fileName);
				assert.equal(
					reservedFile.source ?? reservedFile.code,
					type === 'asset' ? 'original asset' : 'console.log("original chunk");'
				);
				assert.deepEqual(warnings, []);
			} finally {
				await bundle.close();
			}
		});
	}

	it('preserves assets emitted by augmentChunkHash that collide with a chunk filename', async () => {
		const bundle = await rollup.rollup({
			input: 'main',
			plugins: [loader({ main: `console.log(42);` })]
		});
		try {
			const options = { format: 'es', entryFileNames: '[hash].js' };
			const { output: original } = await bundle.generate(options);
			const { output } = await bundle.generate({
				...options,
				plugins: [
					{
						augmentChunkHash() {
							this.emitFile({ type: 'asset', fileName: original[0].fileName, source: 'keep' });
						}
					}
				]
			});
			const chunk = output.find(file => file.type === 'chunk');
			const asset = output.find(file => file.type === 'asset');
			assert.equal(output.length, 2);
			assert.notEqual(chunk.fileName, original[0].fileName);
			assert.equal(chunk.code, original[0].code);
			assert.equal(asset.fileName, original[0].fileName);
			assert.equal(asset.source, 'keep');
		} finally {
			await bundle.close();
		}
	});

	it('resolves sourcemap collisions independently of renderChunk completion order', async () => {
		const bundle = await rollup.rollup({
			input: ['x', 'y', 'z'],
			plugins: [
				loader({
					x: `import 'main';`,
					y: `import 'main';`,
					z: `import 'main';`,
					main: `console.log('main');`
				})
			]
		});
		try {
			const outputs = [];
			for (const delayedChunk of ['x', 'z']) {
				const { output } = await bundle.generate({
					format: 'es',
					entryFileNames: '[hash].js',
					sourcemap: true,
					sourcemapFileNames: '[hash].map',
					plugins: [
						{
							async renderChunk(code, chunk) {
								if (chunk.name === delayedChunk) {
									await new Promise(resolve => setTimeout(resolve, 10));
								}
							}
						}
					]
				});
				outputs.push(
					output
						.map(({ fileName, code, source }) => ({ fileName, code, source }))
						.sort((left, right) => left.fileName.localeCompare(right.fileName))
				);
			}
			assert.deepEqual(outputs[0], outputs[1]);
		} finally {
			await bundle.close();
		}
	});

	async function generateChunks(options) {
		const { output } = await bundle.generate({
			format: 'es',
			entryFileNames: '[name]-[hash].js',
			chunkFileNames: '[name]-[hash].js',
			...options
		});
		return output.filter(file => file.type === 'chunk');
	}

	it('keeps chunk hashes when sourcemaps are hidden', async () => {
		const withoutMaps = await generateChunks({ sourcemap: false });
		const hiddenMaps = await generateChunks({ sourcemap: 'hidden' });
		assert.deepEqual(
			hiddenMaps.map(({ fileName, code }) => ({ fileName, code })),
			withoutMaps.map(({ fileName, code }) => ({ fileName, code }))
		);
	});

	for (const [description, options1, options2] of [
		['sourcemap comments are added', { sourcemap: false }, { sourcemap: true }],
		[
			'external sourcemap file names change',
			{ sourcemap: true, sourcemapFileNames: '[name]-first.map' },
			{ sourcemap: true, sourcemapFileNames: '[name]-second.map' }
		],
		[
			'external sourcemap base URLs change',
			{ sourcemap: true, sourcemapBaseUrl: 'https://example.com/first/' },
			{ sourcemap: true, sourcemapBaseUrl: 'https://example.com/second/' }
		],
		[
			'inline sourcemap contents change',
			{ sourcemap: 'inline' },
			{ sourcemap: 'inline', sourcemapExcludeSources: true }
		],
		[
			'referenced sourcemap hashes change',
			{ sourcemap: true, sourcemapFileNames: '[name]-[chunkhash]-[hash].map' },
			{
				sourcemap: true,
				sourcemapFileNames: '[name]-[chunkhash]-[hash].map',
				sourcemapExcludeSources: true
			}
		],
		[
			'referenced sourcemap hashes change with a base URL',
			{
				sourcemap: true,
				sourcemapBaseUrl: 'https://example.com/maps/',
				sourcemapFileNames: '[name]-[chunkhash]-[hash].map'
			},
			{
				sourcemap: true,
				sourcemapBaseUrl: 'https://example.com/maps/',
				sourcemapFileNames: '[name]-[chunkhash]-[hash].map',
				sourcemapExcludeSources: true
			}
		]
	]) {
		it(`updates chunk and importer hashes when ${description}`, async () => {
			const chunks1 = await generateChunks(options1);
			const chunks2 = await generateChunks(options2);
			assert.equal(chunks1.length, 2);
			assert.equal(chunks2.length, 2);
			for (let index = 0; index < chunks1.length; index++) {
				assert.equal(chunks1[index].name, chunks2[index].name);
				assert.notEqual(chunks1[index].code, chunks2[index].code);
				assert.notEqual(chunks1[index].fileName, chunks2[index].fileName);
				assert.equal(chunks2[index].map.file, chunks2[index].fileName);
				assert.ok(!chunks2[index].code.includes('!~{'));
			}
			assert.ok(chunks2[0].code.includes(chunks2[1].fileName));
		});
	}

	it('derives the sourcemapFileName of inline sourcemaps from the sourcemap content', async () => {
		const options = { sourcemap: 'inline', sourcemapFileNames: '[name]-[hash].map' };
		const chunksWithSources = await generateChunks(options);
		const chunksWithoutSources = await generateChunks({
			...options,
			sourcemapExcludeSources: true
		});
		for (const { name, sourcemapFileName } of chunksWithSources) {
			assert.match(sourcemapFileName, new RegExp(`^${name}-[\\w-]{8}\\.map$`));
			assert.notEqual(
				sourcemapFileName,
				chunksWithoutSources.find(chunk => chunk.name === name).sourcemapFileName
			);
		}
	});

	it('assigns the same sourcemapFileName to identical inline sourcemaps', async () => {
		const collisionBundle = await rollup.rollup({
			input: ['x', 'y', 'z'],
			plugins: [
				loader({
					x: `import 'main';`,
					y: `import 'main';`,
					z: `import 'main';`,
					main: `console.log('main');`
				})
			]
		});
		try {
			const { output } = await collisionBundle.generate({
				format: 'es',
				entryFileNames: '[hash].js',
				sourcemap: 'inline',
				sourcemapFileNames: '[hash].map'
			});
			const chunks = output.filter(file => file.type === 'chunk');
			assert.equal(chunks.length, 3);
			const getSourcemapFileName = name =>
				chunks.find(chunk => chunk.name === name).sourcemapFileName;
			assert.equal(getSourcemapFileName('y'), getSourcemapFileName('z'));
			assert.notEqual(getSourcemapFileName('x'), getSourcemapFileName('y'));
			assert.equal(new Set(chunks.map(chunk => chunk.fileName)).size, 3);
		} finally {
			await collisionBundle.close();
		}
	});

	for (const options of [
		{ sourcemap: 'inline' },
		{ sourcemap: true, sourcemapBaseUrl: 'https://example.com/maps/' },
		{ sourcemap: true, sourcemapFileNames: '[name]-[chunkhash]-[hash].map' },
		{ sourcemap: 'hidden', sourcemapDebugIds: true }
	]) {
		it(`keeps hashes stable when adding an unrelated entry with ${JSON.stringify(options)}`, async () => {
			const originalChunks = await generateChunks(options);
			const extendedBundle = await rollup.rollup({
				input: ['other', 'main'],
				plugins: [
					loader({
						main: `export const load = () => import('dynamic');`,
						dynamic: `export const value = 42;`,
						other: `console.log('unrelated');`
					})
				]
			});
			try {
				const { output } = await extendedBundle.generate({
					format: 'es',
					entryFileNames: '[name]-[hash].js',
					chunkFileNames: '[name]-[hash].js',
					...options
				});
				for (const original of originalChunks) {
					const extended = output.find(chunk => chunk.name === original.name);
					assert.equal(extended.fileName, original.fileName);
					assert.equal(extended.code, original.code);
				}
			} finally {
				await extendedBundle.close();
			}
		});
	}
});

describe('in-memory sourcemap scopes', () => {
	const getModuleBindings = (chunk, moduleId = chunk.facadeModuleId) => {
		const { generatedRanges, names, originalScopes } = decodeScopes(chunk.map);
		const sourceIndex = chunk.map.sources.findIndex(
			source => source === moduleId || source.endsWith(`/${moduleId}`)
		);
		assert.notEqual(sourceIndex, -1, `The map does not contain the source "${moduleId}".`);
		const moduleScope = originalScopes[sourceIndex][0];
		const moduleRange = generatedRanges.find(range => range.definition?.source === sourceIndex);
		return Object.fromEntries(
			moduleScope.variables.map((variable, index) => [
				names[variable],
				moduleRange.bindings[index] === 0 ? null : names[moduleRange.bindings[index] - 1]
			])
		);
	};

	it('binds a variable to the name its own chunk renders when another chunk deconflicts it', async () => {
		const bundle = await rollup.rollup({
			input: ['shared', 'main'],
			plugins: [
				loader({
					main: `import { value } from 'shared';\nconst shared = 2;\nconsole.log(value, shared);`,
					shared: `export const value = 1;\nconsole.log(value);`
				})
			]
		});
		try {
			const { output } = await bundle.generate({ format: 'cjs', sourcemap: true });
			const chunks = output.filter(file => file.type === 'chunk');
			assert.equal(chunks.length, 2);
			const chunkByFacadeModule = new Map(chunks.map(chunk => [chunk.facadeModuleId, chunk]));
			const sharedChunk = chunkByFacadeModule.get('shared');
			const mainChunk = chunkByFacadeModule.get('main');
			// The local "shared" forces the import of the already rendered shared chunk to be
			// renamed, while that chunk keeps rendering its own variable as "value".
			assert.ok(mainChunk.code.includes('shared$1.value'));
			assert.ok(!sharedChunk.code.includes('shared$1'));
			assert.deepEqual(getModuleBindings(sharedChunk), { value: 'value' });
			assert.deepEqual(getModuleBindings(mainChunk), {
				shared: 'shared',
				value: 'shared$1.value'
			});
			for (const chunk of chunks) {
				assert.deepEqual(findScopeProblems(chunk.map, chunk.code), []);
			}
		} finally {
			await bundle.close();
		}
	});

	it('generates scopes for every chunk when preserving modules', async () => {
		const bundle = await rollup.rollup({
			input: 'main',
			plugins: [
				loader({
					main: `import { double } from 'math';\nexport const quadruple = value => double(double(value));`,
					math: `export function double(value) {\n\treturn value * 2;\n}`
				})
			]
		});
		try {
			const { output } = await bundle.generate({
				format: 'es',
				preserveModules: true,
				sourcemap: true
			});
			const chunks = output.filter(file => file.type === 'chunk');
			assert.equal(chunks.length, 2);
			const expectedBindings = {
				main: { double: 'double', quadruple: 'quadruple' },
				math: { double: 'double' }
			};
			for (const chunk of chunks) {
				const { generatedRanges } = decodeScopes(chunk.map);
				assert.ok(chunk.map.sources[0].endsWith(chunk.facadeModuleId));
				assert.equal(generatedRanges.length, 1);
				assert.deepEqual(getModuleBindings(chunk), expectedBindings[chunk.facadeModuleId]);
				assert.deepEqual(findScopeProblems(chunk.map, chunk.code), []);
			}
		} finally {
			await bundle.close();
		}
	});

	const modulesWithUnusedImport = {
		dep: `export const value = 42;\nconsole.log(value);`,
		main: `import { value } from 'dep';\nconsole.log('entry');`
	};

	it('does not bind an import that the module does not use', async () => {
		const bundle = await rollup.rollup({
			input: 'main',
			plugins: [loader(modulesWithUnusedImport)]
		});
		try {
			const { output } = await bundle.generate({
				format: 'es',
				preserveModules: true,
				sourcemap: true
			});
			const chunks = output.filter(file => file.type === 'chunk');
			const chunkByFacadeModule = new Map(chunks.map(chunk => [chunk.facadeModuleId, chunk]));
			const mainChunk = chunkByFacadeModule.get('main');
			// "dep" includes its export for its own use, but the import of "main" is not
			// rendered, so the scope keeps the name without binding an expression.
			assert.ok(!mainChunk.code.includes('value'));
			assert.deepEqual(getModuleBindings(mainChunk), { value: null });
			assert.deepEqual(getModuleBindings(chunkByFacadeModule.get('dep')), { value: 'value' });
			for (const chunk of chunks) {
				assert.deepEqual(findScopeProblems(chunk.map, chunk.code), []);
			}
		} finally {
			await bundle.close();
		}
	});

	it('binds an import that the chunk renders even when the module does not use it', async () => {
		const bundle = await rollup.rollup({
			input: 'main',
			plugins: [loader(modulesWithUnusedImport)]
		});
		try {
			const {
				output: [chunk]
			} = await bundle.generate({ format: 'es', sourcemap: true });
			// The module is bundled into the same chunk, which therefore declares "value".
			assert.ok(chunk.code.includes('const value = 42;'));
			assert.deepEqual(getModuleBindings(chunk, 'main'), { value: 'value' });
			assert.deepEqual(findScopeProblems(chunk.map, chunk.code), []);
		} finally {
			await bundle.close();
		}
	});

	it('binds an unused import that another module of the chunk renders', async () => {
		const bundle = await rollup.rollup({
			input: 'main',
			external: ['external'],
			plugins: [
				loader({
					main: `import 'other';\nimport { ext } from 'external';\nconsole.log('entry');`,
					other: `import { ext } from 'external';\nconsole.log(ext);`
				})
			]
		});
		try {
			const {
				output: [chunk]
			} = await bundle.generate({ format: 'es', sourcemap: true });
			// "other" imports "ext" into the same chunk, which therefore renders the name.
			assert.ok(chunk.code.includes(`import { ext } from 'external';`));
			assert.deepEqual(getModuleBindings(chunk, 'main'), { ext: 'ext' });
			assert.deepEqual(getModuleBindings(chunk, 'other'), { ext: 'ext' });
			assert.deepEqual(findScopeProblems(chunk.map, chunk.code), []);
		} finally {
			await bundle.close();
		}
	});

	it('derives the hashed name of an inline sourcemap from its scopes', async () => {
		const generateSourcemapFileName = async sourcemapScopes => {
			const bundle = await rollup.rollup({
				input: 'main',
				plugins: [
					loader({ main: `export const double = value => value * 2;\nconsole.log(double(21));` })
				]
			});
			try {
				const {
					output: [chunk]
				} = await bundle.generate({
					format: 'es',
					sourcemap: 'inline',
					sourcemapFileNames: 'maps/[name]-[hash].map',
					sourcemapScopes
				});
				return chunk.sourcemapFileName;
			} finally {
				await bundle.close();
			}
		};
		const scopedFileName = await generateSourcemapFileName(true);
		const unscopedFileName = await generateSourcemapFileName(false);
		assert.notEqual(scopedFileName, unscopedFileName);
	});
});
