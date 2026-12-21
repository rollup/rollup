import ExternalModule from './ExternalModule';
import type Graph from './Graph';
import Module, { type DynamicImport } from './Module';
import type {
	ast,
	CachedModule,
	CustomPluginOptions,
	EmittedChunk,
	HasModuleSideEffects,
	LoadResult,
	ModuleInfo,
	ModuleOptions,
	NormalizedInputOptions,
	NullValue,
	PartialNull,
	Plugin,
	ResolvedId,
	ResolvedImport,
	ResolveIdResult,
	SourceDescription,
	UniqueModuleId
} from './rollup/types';
import { BLANK, EMPTY_OBJECT } from './utils/blank';
import { BUFFER_FORMAT_VERSION } from './utils/bufferInventory';
import { areSourcemapsEqual, decodedSourcemap } from './utils/decodedSourcemap';
import { getAstBufferFormatVersion } from './utils/getAstBuffer';
import { LOGLEVEL_WARN } from './utils/logging';
import {
	error,
	logBadLoader,
	logEntryCannotBeExternal,
	logExternalModulesCannotBeIncludedInManualChunks,
	logExternalModulesCannotBeTransformedToModules,
	logExternalSyntheticExports,
	logIgnoredCachedAstBufferVersion,
	logImplicitDependantCannotBeExternal,
	logInternalIdCannotBeExternal,
	logNonExternalSourcePhaseImport,
	logUnresolvedEntry,
	logUnresolvedImplicitDependant,
	logUnresolvedImport,
	logUnresolvedImportTreatedAsExternal,
	warnDeprecation
} from './utils/logs';
import {
	generateIdByRawIdAndAttributes,
	normalizeModuleId,
	normalizeModuleIdAndAttributes,
	normalizeModuleIdToObject,
	normalizeResolveIdObject,
	normalizeResolveIdResult
} from './utils/moduleId';
import { deserializeLazyAst } from './utils/parseAst';
import { isAbsolute, isRelative, resolve } from './utils/path';
import { replaceLoadContext } from './utils/PluginContext';
import type { PluginDriver } from './utils/PluginDriver';
import relativeId from './utils/relativeId';
import { resolveId, withDefaultResolvedBy } from './utils/resolveId';
import stripBom from './utils/stripBom';
import transform from './utils/transform';
import { URL_LOAD } from './utils/urls';

export interface UnresolvedModule {
	fileName: string | null;
	id: string;
	attributes?: Record<string, string>;
	importer: UniqueModuleId | undefined;
	name: string | null;
}

export interface NormalizedEmittedChunk extends Omit<EmittedChunk, 'id' | 'type'> {
	id: string;
}

export type ModuleLoaderResolveId = (
	source: string,
	importer: string | undefined,
	customOptions: CustomPluginOptions | undefined,
	isEntry: boolean | undefined,
	attributes: Record<string, string>,
	importerAttributes: Record<string, string>,
	importerRawId: string | undefined,
	skip?: readonly { importer: string | undefined; plugin: Plugin; source: string }[] | null
) => Promise<ResolvedId | null>;

type NormalizedResolveIdWithoutDefaults = Exclude<ResolveIdResult, false | NullValue | string> & {
	external?: boolean | 'absolute';
};

type ResolveStaticDependencyPromise = Promise<
	readonly [source: string, resolvedId: ResolvedImport]
>;
type ResolveDynamicDependencyPromise = Promise<
	readonly [dynamicImport: DynamicImport, resolvedId: ResolvedImport | string | null]
>;
type LoadModulePromise = Promise<
	[
		resolveStaticDependencies: ResolveStaticDependencyPromise[],
		resolveDynamicDependencies: ResolveDynamicDependencyPromise[],
		loadAndResolveDependencies: Promise<void>
	]
>;
type PreloadType = boolean | 'resolveDependencies';
const RESOLVE_DEPENDENCIES: PreloadType = 'resolveDependencies';

export class ModuleLoader {
	private readonly hasModuleSideEffects: HasModuleSideEffects;
	private hasWarnedAboutCachedAstBufferVersion = false;
	private readonly implicitEntryModules = new Set<Module>();
	private readonly sortedEntryModules: Module[] = [];
	private readonly entryModules = new Set<Module>();
	private latestLoadModulesPromise: Promise<unknown> = Promise.resolve();
	private readonly moduleLoadPromises = new Map<Module, LoadModulePromise>();
	private readonly modulesWithLoadedDependencies = new Set<Module>();

	constructor(
		private readonly graph: Graph,
		private readonly modulesById: Map<string, Module | ExternalModule>,
		private readonly options: NormalizedInputOptions,
		private readonly pluginDriver: PluginDriver
	) {
		this.hasModuleSideEffects = options.treeshake
			? options.treeshake.moduleSideEffects
			: () => true;
	}

	async addAdditionalModules(
		unresolvedModules: readonly UniqueModuleId[],
		isAddForManualChunks: boolean
	): Promise<Module[]> {
		const result = this.extendLoadModulesPromise(
			Promise.all(
				unresolvedModules.map(unresolvedModule => {
					const { attributes, rawId } = normalizeModuleIdToObject(unresolvedModule);
					return this.loadEntryModule(
						rawId,
						false,
						undefined,
						null,
						isAddForManualChunks,
						attributes
					);
				})
			)
		);
		await this.awaitLoadModulesPromise();
		return result;
	}

	async addEntryModules(
		unresolvedEntryModules: readonly UnresolvedModule[],
		isUserDefined: boolean
	): Promise<{
		entryModules: Module[];
		implicitEntryModules: Module[];
		newEntryModules: Module[];
	}> {
		const newEntryModules = await this.extendLoadModulesPromise(
			Promise.all(
				unresolvedEntryModules.map(({ id, importer, attributes }) =>
					this.loadEntryModule(id, true, importer, null, undefined, attributes)
				)
			).then(entryModules => {
				let shouldReorder = false;
				for (const [index, entryModule] of entryModules.entries()) {
					if (isUserDefined) {
						const indices = (entryModule.entryIndicesByName ??= new Map());
						const name = unresolvedEntryModules[index].name ?? undefined;
						if (!indices.has(name)) {
							indices.set(name, index);
						}
					}
					addChunkNamesToModule(entryModule, unresolvedEntryModules[index], isUserDefined);
					if (!this.entryModules.has(entryModule)) {
						this.sortedEntryModules.push(entryModule);
						this.entryModules.add(entryModule);
						shouldReorder = true;
					}
				}
				if (shouldReorder) {
					this.sortedEntryModules.sort((a, b) => (a.id > b.id ? 1 : -1));
				}
				return entryModules;
			})
		);
		await this.awaitLoadModulesPromise();
		return {
			entryModules: this.sortedEntryModules,
			implicitEntryModules: [...this.implicitEntryModules],
			newEntryModules
		};
	}

	async emitChunk({
		fileName,
		id,
		importer,
		name,
		implicitlyLoadedAfterOneOf,
		preserveSignature,
		attributes
	}: NormalizedEmittedChunk): Promise<Module> {
		const unresolvedModule: UnresolvedModule = {
			attributes,
			fileName: fileName || null,
			id,
			importer: importer && normalizeModuleId(importer),
			name: name || null
		};
		const module = implicitlyLoadedAfterOneOf
			? await this.addEntryWithImplicitDependants(unresolvedModule, implicitlyLoadedAfterOneOf)
			: (await this.addEntryModules([unresolvedModule], false)).newEntryModules[0];
		if (preserveSignature != null) {
			module.preserveSignature = preserveSignature;
		}
		return module;
	}

	public async preloadModule({
		attributes,
		id,
		resolveDependencies,
		...moduleOptions
	}: {
		id: UniqueModuleId;
		attributes?: Record<string, string> | null;
		resolveDependencies?: boolean;
	} & Partial<PartialNull<ModuleOptions>>): Promise<ModuleInfo> {
		const { attributes: moduleAttributes = EMPTY_OBJECT, rawId } = normalizeModuleIdAndAttributes(
			id,
			attributes
		);
		const module = await this.fetchModule(
			this.toResolvedImport(
				this.getResolvedIdWithDefaults({ ...moduleOptions, id: rawId }, moduleAttributes)!
			),
			undefined,
			false,
			resolveDependencies ? RESOLVE_DEPENDENCIES : true
		);
		return module.info;
	}

	resolveId: ModuleLoaderResolveId = async (
		source,
		importer,
		customOptions,
		isEntry,
		attributes,
		importerAttributes,
		importerRawId,
		skip = null
	) =>
		this.getResolvedIdWithDefaults(
			this.getNormalizedResolvedIdWithoutDefaults(
				this.options.external(source, importer, false, {
					attributes,
					importerAttributes,
					importerRawId
				})
					? false
					: await resolveId(
							source,
							importer,
							this.pluginDriver,
							this.resolveId,
							skip,
							customOptions,
							typeof isEntry === 'boolean' ? isEntry : !importer,
							attributes,
							importerAttributes,
							importerRawId,
							this.options
						),
				importer,
				source,
				attributes,
				importerAttributes,
				importerRawId
			),
			attributes
		);

	private addEntryWithImplicitDependants(
		unresolvedModule: UnresolvedModule,
		implicitlyLoadedAfter: readonly UniqueModuleId[]
	): Promise<Module> {
		return this.extendLoadModulesPromise(
			this.loadEntryModule(
				unresolvedModule.id,
				false,
				unresolvedModule.importer,
				null,
				undefined,
				unresolvedModule.attributes
			).then(async entryModule => {
				addChunkNamesToModule(entryModule, unresolvedModule, false);
				if (!entryModule.info.isEntry) {
					const implicitlyLoadedAfterModules = await Promise.all(
						implicitlyLoadedAfter.map(id => {
							const { attributes, rawId } = normalizeModuleIdToObject(id);
							return this.loadEntryModule(
								rawId,
								false,
								unresolvedModule.importer,
								entryModule.id,
								undefined,
								attributes
							);
						})
					);
					// We need to check again if this is still an entry module as these
					// changes need to be performed atomically to avoid race conditions
					// if the same module is re-emitted as an entry module.
					// The inverse changes happen in "handleExistingModule"
					if (!entryModule.info.isEntry) {
						this.implicitEntryModules.add(entryModule);
						for (const module of implicitlyLoadedAfterModules) {
							entryModule.implicitlyLoadedAfter.add(module);
						}
						for (const dependent of entryModule.implicitlyLoadedAfter) {
							dependent.implicitlyLoadedBefore.add(entryModule);
						}
					}
				}
				return entryModule;
			})
		);
	}

	private async addModuleSource(
		id: string,
		importer: string | undefined,
		module: Module
	): Promise<void> {
		const sourceDescription = await this.loadSourceDescription(id, importer, module);
		const cachedModule = this.graph.cachedModules.get(id);
		const cached =
			cachedModule &&
			!cachedModule.customTransformCache &&
			cachedModule.originalCode === sourceDescription.code &&
			this.hasCompatibleAstBuffer(cachedModule)
				? cachedModule
				: null;
		const loadSourcemap = cached ? decodedSourcemap(sourceDescription.map) : undefined;
		if (
			cached &&
			loadSourcemap !== undefined &&
			(cached.loadSourcemap === false ||
				// A legacy entry with a map may contain an already combined sourcemap.
				(cached.loadSourcemap === undefined
					? cached.originalSourcemap == null && loadSourcemap === null
					: areSourcemapsEqual(cached.loadSourcemap, loadSourcemap)))
		) {
			const originalModuleOptions = {
				meta: { ...module.info.meta },
				moduleSideEffects: module.info.moduleSideEffects,
				syntheticNamedExports: module.info.syntheticNamedExports
			};
			module.updateOptions(cached);
			if (
				await this.pluginDriver.hookFirst('shouldTransformCachedModule', [
					{
						ast: deserializeLazyAst(cached.astBuffer) as ast.LazyNode<ast.Program>,
						attributes: cached.attributes,
						code: cached.code,
						id: cached.id,
						meta: cached.meta,
						moduleSideEffects: cached.moduleSideEffects,
						rawId: cached.rawId,
						resolvedSources: cached.resolvedIds,
						syntheticNamedExports: cached.syntheticNamedExports
					}
				])
			) {
				module.updateOptions(originalModuleOptions, { replaceExistingMeta: true });
			} else {
				if (cached.transformFiles) {
					for (const emittedFile of cached.transformFiles) this.pluginDriver.emitFile(emittedFile);
				}
				await module.setSource(
					cached.loadSourcemap === false ? { ...cached, originalSourcemap: loadSourcemap } : cached
				);
				return;
			}
		}
		module.updateOptions(sourceDescription);
		await module.setSource(
			await transform(
				sourceDescription,
				loadSourcemap === undefined ? decodedSourcemap(sourceDescription.map) : loadSourcemap,
				module,
				this.pluginDriver,
				this.options
			)
		);
	}

	private async awaitLoadModulesPromise(): Promise<void> {
		let startingPromise;
		do {
			startingPromise = this.latestLoadModulesPromise;
			await startingPromise;
		} while (startingPromise !== this.latestLoadModulesPromise);
	}

	private extendLoadModulesPromise<T>(loadNewModulesPromise: Promise<T>): Promise<T> {
		this.latestLoadModulesPromise = Promise.all([
			loadNewModulesPromise,
			this.latestLoadModulesPromise
		]);
		this.latestLoadModulesPromise.catch(() => {
			/* Avoid unhandled Promise rejections */
		});
		return loadNewModulesPromise;
	}

	private async fetchDynamicDependencies(
		module: Module,
		resolveDynamicImportPromises: readonly ResolveDynamicDependencyPromise[]
	): Promise<void> {
		const dependencies = await Promise.all(
			resolveDynamicImportPromises.map(resolveDynamicImportPromise =>
				resolveDynamicImportPromise.then(async ([{ argument, node }, resolvedId]) => {
					if (resolvedId === null) return null;
					if (typeof resolvedId === 'string') {
						node.resolution = resolvedId;
						return null;
					}
					if (node.phase === 'source' && !resolvedId.external) {
						return error(
							logNonExternalSourcePhaseImport(
								typeof argument === 'string' ? argument : relativeId(resolvedId.id),
								module.id
							)
						);
					}
					return (node.resolution = await this.fetchResolvedDependency(
						relativeId(resolvedId.id),
						module.id,
						resolvedId
					));
				})
			)
		);
		for (const dependency of dependencies) {
			if (dependency) {
				module.dynamicDependencies.add(dependency);
				dependency.dynamicImporters.push(module.id);
			}
		}
	}

	// If this is a preload, then this method always waits for the dependencies of
	// the module to be resolved.
	// Otherwise, if the module does not exist, it waits for the module and all
	// its dependencies to be loaded.
	// Otherwise, it returns immediately.
	private async fetchModule(
		{ attributes, id, rawId, meta, moduleSideEffects, syntheticNamedExports }: ResolvedImport,
		importer: string | undefined,
		isEntry: boolean,
		isPreload: PreloadType
	): Promise<Module> {
		const existingModule = this.modulesById.get(id);
		if (existingModule instanceof Module) {
			await this.handleExistingModule(existingModule, isEntry, isPreload);
			return existingModule;
		}

		if (existingModule instanceof ExternalModule) {
			return error(logExternalModulesCannotBeTransformedToModules(existingModule.id));
		}

		const module = new Module(
			this.graph,
			id,
			rawId,
			this.options,
			isEntry,
			moduleSideEffects,
			syntheticNamedExports,
			meta,
			attributes
		);
		this.modulesById.set(id, module);
		const loadPromise: LoadModulePromise = this.addModuleSource(id, importer, module).then(() => [
			this.getResolveStaticDependencyPromises(module),
			this.getResolveDynamicImportPromises(module),
			loadAndResolveDependenciesPromise
		]);
		const loadAndResolveDependenciesPromise = waitForDependencyResolution(loadPromise).then(() =>
			this.pluginDriver.hookParallel('moduleParsed', [module.info])
		);
		loadAndResolveDependenciesPromise.catch(() => {
			/* avoid unhandled promise rejections */
		});
		this.moduleLoadPromises.set(module, loadPromise);
		const resolveDependencyPromises = await loadPromise;
		if (!isPreload) {
			await this.fetchModuleDependencies(module, ...resolveDependencyPromises);
		} else if (isPreload === RESOLVE_DEPENDENCIES) {
			await loadAndResolveDependenciesPromise;
		}
		return module;
	}

	private async fetchModuleDependencies(
		module: Module,
		resolveStaticDependencyPromises: readonly ResolveStaticDependencyPromise[],
		resolveDynamicDependencyPromises: readonly ResolveDynamicDependencyPromise[],
		loadAndResolveDependenciesPromise: Promise<void>
	): Promise<void> {
		if (this.modulesWithLoadedDependencies.has(module)) {
			return;
		}
		this.modulesWithLoadedDependencies.add(module);
		await Promise.all([
			this.fetchStaticDependencies(module, resolveStaticDependencyPromises),
			this.fetchDynamicDependencies(module, resolveDynamicDependencyPromises)
		]);
		module.linkImports();
		// To handle errors when resolving dependencies or in moduleParsed
		await loadAndResolveDependenciesPromise;
	}

	private fetchResolvedDependency(
		source: string,
		importer: string,
		resolvedId: ResolvedImport
	): Promise<Module | ExternalModule> {
		if (resolvedId.external) {
			const { attributes, external, id, rawId, moduleSideEffects, meta } = resolvedId;
			let externalModule = this.modulesById.get(id);
			if (!externalModule) {
				externalModule = new ExternalModule(
					this.options,
					id,
					rawId,
					moduleSideEffects,
					meta,
					external !== 'absolute' && isAbsolute(id),
					attributes
				);
				this.modulesById.set(id, externalModule);
			} else if (!(externalModule instanceof ExternalModule)) {
				return error(logInternalIdCannotBeExternal(source, importer));
			}
			return Promise.resolve(externalModule);
		}
		return this.fetchModule(resolvedId, importer, false, false);
	}

	private async fetchStaticDependencies(
		module: Module,
		resolveStaticDependencyPromises: readonly ResolveStaticDependencyPromise[]
	): Promise<void> {
		for (const dependency of await Promise.all(
			resolveStaticDependencyPromises.map(resolveStaticDependencyPromise =>
				resolveStaticDependencyPromise.then(([source, resolvedId]) => {
					if (module.sourcePhaseSources.has(source) && !resolvedId.external) {
						return error(logNonExternalSourcePhaseImport(source, module.id));
					}
					return this.fetchResolvedDependency(source, module.id, resolvedId);
				})
			)
		)) {
			module.dependencies.add(dependency);
			dependency.importers.push(module.id);
		}
		if (!this.options.treeshake || module.info.moduleSideEffects === 'no-treeshake') {
			for (const dependency of module.dependencies) {
				if (dependency instanceof Module) {
					dependency.importedFromNotTreeshaken = true;
				}
			}
		}
	}

	private getNormalizedResolvedIdWithoutDefaults(
		resolveIdResult: ResolveIdResult,
		importer: string | undefined,
		source: string,
		attributes: Record<string, string>,
		importerAttributes: Record<string, string>,
		importerRawId?: string
	): NormalizedResolveIdWithoutDefaults | null {
		const { makeAbsoluteExternalsRelative } = this.options;
		if (resolveIdResult) {
			if (typeof resolveIdResult === 'object') {
				const external =
					resolveIdResult.external ||
					this.options.external(resolveIdResult.id, importer, true, {
						attributes: resolveIdResult.attributes || attributes,
						importerAttributes,
						importerRawId
					});
				return {
					...resolveIdResult,
					external:
						external &&
						(external === 'relative' ||
							!isAbsolute(resolveIdResult.id) ||
							(external === true &&
								isNotAbsoluteExternal(resolveIdResult.id, source, makeAbsoluteExternalsRelative)) ||
							'absolute')
				};
			}

			const external = this.options.external(resolveIdResult, importer, true, {
				attributes,
				importerAttributes,
				importerRawId
			});
			return {
				external:
					external &&
					(isNotAbsoluteExternal(resolveIdResult, source, makeAbsoluteExternalsRelative) ||
						'absolute'),
				id:
					external && makeAbsoluteExternalsRelative
						? normalizeRelativeExternalId(resolveIdResult, importer)
						: resolveIdResult
			};
		}

		const id = makeAbsoluteExternalsRelative
			? normalizeRelativeExternalId(source, importer)
			: source;
		if (
			resolveIdResult !== false &&
			!this.options.external(id, importer, true, {
				attributes,
				importerAttributes,
				importerRawId
			})
		) {
			return null;
		}
		return {
			external: isNotAbsoluteExternal(id, source, makeAbsoluteExternalsRelative) || 'absolute',
			id
		};
	}

	private getResolveDynamicImportPromises(module: Module): ResolveDynamicDependencyPromise[] {
		return module.dynamicImports.map(async dynamicImport => {
			const resolvedId = await this.resolveDynamicImport(
				module,
				dynamicImport.argument,
				module.id,
				dynamicImport.attributes
			);
			if (!resolvedId || typeof resolvedId === 'string') {
				dynamicImport.node.shouldIncludeDynamicAttributes = true;
			} else {
				dynamicImport.node.shouldIncludeDynamicAttributes = !!resolvedId.external;
				dynamicImport.resolution = resolvedId;
			}
			return [dynamicImport, resolvedId] as const;
		});
	}

	private getResolveStaticDependencyPromises(module: Module): ResolveStaticDependencyPromise[] {
		return Array.from(module.sourcesWithAttributesList)
			.map(([source, attributesList]) =>
				attributesList.map(attributes => [source, attributes] as const)
			)
			.flat()
			.map(async ([source, attributes]) => {
				const id = generateIdByRawIdAndAttributes(source, attributes);
				const existingResolution = module.resolvedIds[id];
				if (existingResolution) {
					return [source, existingResolution] as const;
				}
				const resolution = this.toResolvedImport(
					this.handleInvalidResolvedId(
						await this.resolveId(
							source,
							module.id,
							EMPTY_OBJECT,
							false,
							attributes,
							module.info.attributes,
							module.info.rawId
						),
						source,
						module.id,
						attributes
					)
				);
				module.resolvedIds[id] = resolution;
				return [source, resolution] as const;
			});
	}

	private getResolvedIdWithDefaults(
		resolvedId: NormalizedResolveIdWithoutDefaults | null,
		attributes: Record<string, string>
	): ResolvedId | null {
		if (!resolvedId) {
			return null;
		}
		const external = resolvedId.external || false;
		return {
			attributes: resolvedId.attributes || attributes,
			external,
			id: resolvedId.id,
			meta: resolvedId.meta || {},
			moduleSideEffects:
				resolvedId.moduleSideEffects ?? this.hasModuleSideEffects(resolvedId.id, !!external),
			resolvedBy: resolvedId.resolvedBy ?? 'rollup',
			syntheticNamedExports: resolvedId.syntheticNamedExports ?? false
		};
	}

	private async handleExistingModule(module: Module, isEntry: boolean, isPreload: PreloadType) {
		const loadPromise = this.moduleLoadPromises.get(module)!;
		if (isPreload) {
			return isPreload === RESOLVE_DEPENDENCIES
				? waitForDependencyResolution(loadPromise)
				: loadPromise;
		}
		if (isEntry) {
			// This reverts the changes in addEntryWithImplicitDependants and needs to
			// be performed atomically
			module.info.isEntry = true;
			this.implicitEntryModules.delete(module);
			for (const dependent of module.implicitlyLoadedAfter) {
				dependent.implicitlyLoadedBefore.delete(module);
			}
			module.implicitlyLoadedAfter.clear();
		}
		return this.fetchModuleDependencies(module, ...(await loadPromise));
	}

	private handleInvalidResolvedId(
		resolvedId: ResolvedId | null,
		source: string,
		importer: string,
		attributes: Record<string, string>
	): ResolvedId {
		if (resolvedId === null) {
			if (isRelative(source)) {
				return error(logUnresolvedImport(source, importer, attributes));
			}
			this.options.onLog(
				LOGLEVEL_WARN,
				logUnresolvedImportTreatedAsExternal(source, importer, attributes)
			);
			return {
				attributes,
				external: true,
				id: source,
				meta: {},
				moduleSideEffects: this.hasModuleSideEffects(source, true),
				resolvedBy: 'rollup',
				syntheticNamedExports: false
			};
		} else if (resolvedId.external && resolvedId.syntheticNamedExports) {
			this.options.onLog(LOGLEVEL_WARN, logExternalSyntheticExports(source, importer, attributes));
		}
		return resolvedId;
	}

	private hasCompatibleAstBuffer(cachedModule: CachedModule): boolean {
		const cachedFormatVersion = getAstBufferFormatVersion(cachedModule.astBuffer);
		if (cachedFormatVersion === BUFFER_FORMAT_VERSION) {
			return true;
		}
		if (!this.hasWarnedAboutCachedAstBufferVersion) {
			this.hasWarnedAboutCachedAstBufferVersion = true;
			this.options.onLog(LOGLEVEL_WARN, logIgnoredCachedAstBufferVersion(cachedFormatVersion));
		}
		return false;
	}

	private async loadEntryModule(
		unresolvedId: string,
		isEntry: boolean,
		importer: UniqueModuleId | undefined,
		implicitlyLoadedBefore: UniqueModuleId | null,
		isLoadForManualChunks = false,
		attributes: Record<string, string> = EMPTY_OBJECT
	): Promise<Module> {
		const implicitlyLoadedBeforeId = implicitlyLoadedBefore
			? normalizeModuleId(implicitlyLoadedBefore)
			: null;
		const {
			attributes: importerAttributes,
			rawId: importerRawId,
			id: importerId
		} = importer ? normalizeModuleIdToObject(importer) : BLANK;
		const resolveIdResult = await resolveId(
			unresolvedId,
			importerId,
			this.pluginDriver,
			this.resolveId,
			null,
			EMPTY_OBJECT,
			true,
			attributes,
			importerAttributes,
			importerRawId,
			this.options
		);

		if (resolveIdResult == null) {
			return error(
				implicitlyLoadedBeforeId === null
					? logUnresolvedEntry(unresolvedId, attributes)
					: logUnresolvedImplicitDependant(unresolvedId, implicitlyLoadedBeforeId, attributes)
			);
		}
		const isExternalModules = typeof resolveIdResult === 'object' && resolveIdResult.external;
		if (resolveIdResult === false || isExternalModules) {
			return error(
				implicitlyLoadedBeforeId === null
					? isExternalModules && isLoadForManualChunks
						? logExternalModulesCannotBeIncludedInManualChunks(unresolvedId, attributes)
						: logEntryCannotBeExternal(unresolvedId, attributes)
					: logImplicitDependantCannotBeExternal(unresolvedId, implicitlyLoadedBeforeId, attributes)
			);
		}
		return this.fetchModule(
			this.toResolvedImport(
				this.getResolvedIdWithDefaults(
					typeof resolveIdResult === 'object'
						? (resolveIdResult as NormalizedResolveIdWithoutDefaults)
						: { id: resolveIdResult },
					attributes
				)!
			),
			undefined,
			isEntry,
			false
		);
	}

	private async loadSourceDescription(
		id: string,
		importer: string | undefined,
		module: Module
	): Promise<SourceDescription> {
		let source: LoadResult;
		try {
			source = await this.pluginDriver.hookFirst(
				'load',
				[id, { attributes: module.info.attributes, rawId: module.info.rawId }],
				replaceLoadContext
			);
			if (source === null) {
				this.graph.watchFiles[module.info.rawId] = true;
				source = await this.options.fs.readFile(module.info.rawId, { encoding: 'utf8' });
			} else if (typeof source === 'object' && (source as any).attributes) {
				warnDeprecation(
					'Returning attributes from the "load" hook is deprecated.',
					URL_LOAD,
					true,
					this.options
				);
			}
		} catch (error_: any) {
			let message = `Could not load ${id}`;
			if (importer) message += ` (imported by ${relativeId(importer)})`;
			message += `: ${error_.message}`;
			error_.message = message;
			throw error_;
		}
		const sourceDescription =
			typeof source === 'string'
				? { code: source }
				: source != null && typeof source === 'object' && typeof source.code === 'string'
					? source
					: error(logBadLoader(id));
		sourceDescription.code = stripBom(sourceDescription.code);
		return sourceDescription;
	}

	private toResolvedImport(resolveIdResult: ResolvedId): ResolvedImport {
		const { id, attributes } = resolveIdResult;
		return {
			...resolveIdResult,
			id: generateIdByRawIdAndAttributes(id, attributes),
			rawId: id
		};
	}

	private async resolveDynamicImport(
		module: Module,
		specifier: string | ast.Expression,
		importer: string,
		attributes: Record<string, string>
	): Promise<ResolvedImport | string | null> {
		const pluginResult = await this.pluginDriver.hookFirstAndGetPlugin('resolveDynamicImport', [
			specifier,
			importer,
			{ attributes, importerAttributes: module.info.attributes, importerRawId: module.info.rawId }
		]);
		const resolution = pluginResult && pluginResult[0];
		const resolvedBy = resolution ? pluginResult[1].name : undefined;
		if (typeof specifier !== 'string') {
			if (typeof resolution === 'string') {
				return resolution;
			}
			if (!resolution) {
				return null;
			}
			return this.toResolvedImport(
				this.getResolvedIdWithDefaults(
					withDefaultResolvedBy(
						normalizeResolveIdObject(resolution as NormalizedResolveIdWithoutDefaults),
						resolvedBy
					),
					attributes
				) as ResolvedId
			);
		}
		if (resolution == null) {
			const id = generateIdByRawIdAndAttributes(specifier, attributes);
			const existingResolution = module.resolvedIds[id];
			if (existingResolution) {
				return existingResolution;
			}
			const resolution = this.handleInvalidResolvedId(
				await this.resolveId(
					specifier,
					module.id,
					EMPTY_OBJECT,
					false,
					attributes,
					module.info.attributes,
					module.info.rawId
				),
				specifier,
				module.id,
				attributes
			);
			module.resolvedIds[id] = this.toResolvedImport(resolution);
			return module.resolvedIds[id];
		}
		const normalizedResolution = this.getNormalizedResolvedIdWithoutDefaults(
			normalizeResolveIdResult(resolution),
			importer,
			specifier,
			attributes,
			module.info.attributes,
			module.info.rawId
		);
		return this.toResolvedImport(
			this.handleInvalidResolvedId(
				this.getResolvedIdWithDefaults(
					normalizedResolution && withDefaultResolvedBy(normalizedResolution, resolvedBy),
					attributes
				),
				specifier,
				importer,
				attributes
			)
		);
	}
}

function normalizeRelativeExternalId(source: string, importer: string | undefined): string {
	return isRelative(source)
		? importer
			? resolve(importer, '..', source)
			: resolve(source)
		: source;
}

function addChunkNamesToModule(
	module: Module,
	{ fileName, name }: UnresolvedModule,
	isUserDefined: boolean
): void {
	if (fileName !== null) {
		module.chunkFileNames.add(fileName);
	} else if (name !== null) {
		module.chunkNames.push({ isUserDefined, name });
		module.chunkNames.sort((a, b) => (a.name > b.name ? 1 : -1));
	}
}

function isNotAbsoluteExternal(
	id: string,
	source: string,
	makeAbsoluteExternalsRelative: boolean | 'ifRelativeSource'
): boolean {
	return (
		makeAbsoluteExternalsRelative === true ||
		(makeAbsoluteExternalsRelative === 'ifRelativeSource' && isRelative(source)) ||
		!isAbsolute(id)
	);
}

async function waitForDependencyResolution(loadPromise: LoadModulePromise) {
	const [resolveStaticDependencyPromises, resolveDynamicImportPromises] = await loadPromise;
	return Promise.all([...resolveStaticDependencyPromises, ...resolveDynamicImportPromises]);
}
