import MagicString, { Bundle as MagicStringBundle, type SourceMap } from 'magic-string';
import { relative } from '../browser/src/path';
import ExportDefaultDeclaration from './ast/nodes/ExportDefaultDeclaration';
import FunctionDeclaration from './ast/nodes/FunctionDeclaration';
import Identifier from './ast/nodes/Identifier';
import type ImportExpression from './ast/nodes/ImportExpression';
import { formatsMaybeAccessDocumentCurrentScript, IS_NODE } from './ast/nodes/MetaProperty';
import VariableDeclaration from './ast/nodes/VariableDeclaration';
import VariableDeclarator from './ast/nodes/VariableDeclarator';
import type ChildScope from './ast/scopes/ChildScope';
import ExportDefaultVariable from './ast/variables/ExportDefaultVariable';
import type ExternalVariable from './ast/variables/ExternalVariable';
import LocalVariable from './ast/variables/LocalVariable';
import NamespaceVariable from './ast/variables/NamespaceVariable';
import SyntheticNamedExportVariable from './ast/variables/SyntheticNamedExportVariable';
import type Variable from './ast/variables/Variable';
import ExternalChunk, { formatAttributes } from './ExternalChunk';
import ExternalModule from './ExternalModule';
import finalisers from './finalisers/index';
import Module from './Module';
import type {
	GetInterop,
	GlobalsOption,
	InternalModuleFormat,
	LogHandler,
	NormalizedInputOptions,
	NormalizedOutputOptions,
	OutputChunk,
	PreRenderedChunk,
	RenderedChunk,
	RenderedModule
} from './rollup/types';
import { createAddons } from './utils/addons';
import { EMPTY_OBJECT } from './utils/blank';
import { canBeOriginalSource } from './utils/collapseSourcemaps';
import { deconflictChunk, type DependenciesToBeDeconflicted } from './utils/deconflictChunk';
import { escapeId } from './utils/escapeId';
import {
	assignExportsToMangledNames,
	assignExportsToNames,
	getExternalNamespaceId,
	isNamespaceExportName,
	unescapeExportName
} from './utils/exportNames';
import type { GenerateCodeSnippets } from './utils/generateCodeSnippets';
import { collectModuleScopes, type SourceScopes } from './utils/generateSourcemapScopes';
import getExportMode from './utils/getExportMode';
import getIndentString from './utils/getIndentString';
import { getNewArray, getOrCreate } from './utils/getOrCreate';
import { getStaticDependencies } from './utils/getStaticDependencies';
import type { HashPlaceholderGenerator } from './utils/hashPlaceholders';
import { DEFAULT_HASH_SIZE, replacePlaceholders } from './utils/hashPlaceholders';
import { makeLegal } from './utils/identifierHelpers';
import {
	defaultInteropHelpersByInteropType,
	DOCUMENT_CURRENT_SCRIPT,
	HELPER_NAMES,
	isDefaultAProperty,
	namespaceInteropHelpersByInteropType
} from './utils/interopHelpers';
import { LOGLEVEL_WARN } from './utils/logging';
import {
	error,
	logAmbiguousGlobalName,
	logCyclicCrossChunkReexport,
	logEmptyChunk,
	logMissingGlobalName,
	logUnexpectedNamedImport,
	logUnexpectedNamespaceReexport
} from './utils/logs';
import type { OutputBundleWithPlaceholders } from './utils/outputBundle';
import { FILE_PLACEHOLDER } from './utils/outputBundle';
import { basename, extname, isAbsolute, normalize, resolve } from './utils/path';
import type { PluginDriver } from './utils/PluginDriver';
import { getAliasName, getDynamicAliasName, getImportPath } from './utils/relativeId';
import type { RenderOptions } from './utils/renderHelpers';
import { makeUnique, renderNamePattern } from './utils/renderNamePattern';
import { MISSING_EXPORT_SHIM_VARIABLE } from './utils/variableNames';

export interface ModuleDeclarations {
	dependencies: ChunkDependency[];
	exports: ChunkExports;
}

type PreliminaryFileName = PreliminaryFileNameWithPlaceholder | FixedPreliminaryFileName;

export interface ChunkRenderResult {
	chunk: Chunk;
	magicString: MagicStringBundle;
	preliminaryFileName: PreliminaryFileName;
	preliminarySourcemapFileName: PreliminaryFileName | null;
	moduleScopes: Map<Module, SourceScopes> | null;
	usedModules: Module[];
}

interface PreliminaryFileNameWithPlaceholder {
	fileName: string;
	hashPlaceholder: string;
}

interface FixedPreliminaryFileName {
	fileName: string;
	hashPlaceholder: null;
}

export type ResolvedDynamicImport = (
	| { chunk: Chunk; externalChunk: null; facadeChunk: Chunk | undefined; resolution: Module }
	| { chunk: null; externalChunk: ExternalChunk; facadeChunk: null; resolution: ExternalModule }
	| { chunk: null; externalChunk: null; facadeChunk: null; resolution: string | null }
) & { attributes: Record<string, string>; node: ImportExpression };

export interface ChunkDependency {
	attributes: string | null;
	defaultVariableName: string | undefined;
	globalName: string | false | undefined;
	importPath: string;
	imports: ImportSpecifier[] | null;
	isChunk: boolean;
	name: string;
	namedExportsMode: boolean;
	namespaceVariableName: string | undefined;
	reexports: ReexportSpecifier[] | null;
	sourcePhaseImport: string | undefined;
}

export type ChunkExports = {
	exported: string;
	expression: string | null;
	hoisted: boolean;
	local: string;
	needsLiveBinding: boolean;
}[];

export interface ReexportSpecifier {
	imported: string;
	needsLiveBinding: boolean;
	reexported: string;
}

export interface ImportSpecifier {
	imported: string;
	local: string;
	phase: 'source' | 'instance';
}

interface FacadeName {
	fileName?: string;
	name?: string;
}

type RenderedDependencies = Map<Chunk | ExternalChunk, ChunkDependency>;

const RESERVED_USED_NAMES = [
	'Object',
	'Promise',
	'module',
	'exports',
	'require',
	'__filename',
	'__dirname',
	...HELPER_NAMES
];
const NON_ASSET_EXTENSIONS = new Set([
	'.js',
	'.jsx',
	'.ts',
	'.tsx',
	'.mjs',
	'.mts',
	'.cjs',
	'.cts'
]);

function getGlobalName(
	chunk: ExternalChunk,
	globals: GlobalsOption,
	hasExports: boolean,
	boundVariantsByRawId: Map<string, number>,
	log: LogHandler
): string | undefined {
	const { attributes, rawId } = chunk.moduleInfo;
	const globalName =
		typeof globals === 'function'
			? globals(rawId, { attributes })
			: Object.hasOwn(globals, rawId) && globals[rawId];
	if (globalName) {
		if (hasExports && typeof globals === 'object') {
			warnIfAmbiguousGlobalName(rawId, globalName, boundVariantsByRawId, log);
		}
		return globalName;
	}

	if (hasExports) {
		log(LOGLEVEL_WARN, logMissingGlobalName(chunk.id, chunk.variableName));
		return chunk.variableName;
	}
}

function warnIfAmbiguousGlobalName(
	rawId: string,
	globalName: string,
	boundVariantsByRawId: Map<string, number>,
	log: LogHandler
): void {
	const boundVariants = boundVariantsByRawId.get(rawId) ?? 0;
	if (boundVariants === 1) {
		log(LOGLEVEL_WARN, logAmbiguousGlobalName(rawId, globalName));
	}
	boundVariantsByRawId.set(rawId, boundVariants + 1);
}

export default class Chunk {
	// placeholder declaration, only relevant for ExternalChunk
	defaultVariableName?: undefined;
	dependencies = new Set<Chunk | ExternalChunk>();
	readonly entryModules: Module[] = [];
	execIndex: number;
	exportMode: 'none' | 'named' | 'default' = 'named';
	facadeModule: Module | null = null;
	inputIndex?: number;
	namespaceVariableName = '';
	suggestedVariableName: string;
	variableName = '';
	isManualChunk = false;

	private readonly accessedGlobalsByScope = new Map<ChildScope, Set<string>>();
	private readonly dynamicEntryModules: Module[] = [];
	private dynamicName: string | null = null;
	private readonly exportNamesByVariable = new Map<Variable, string[]>();
	private readonly exports = new Set<Variable>();
	private readonly exportsByName = new Map<string, Variable>();
	private fileName: string | null = null;
	private implicitEntryModules: Module[] = [];
	private readonly implicitlyLoadedBefore = new Set<Chunk>();
	private readonly imports = new Set<Variable>();
	private includedDynamicImports: ResolvedDynamicImport[] | null = null;
	private readonly includedReexportsByModule = new Map<Module, Variable[]>();
	// This may be updated in the constructor
	private readonly isEmpty: boolean = true;
	private name: string | null = null;
	private needsExportsShim = false;
	private preRenderedChunkInfo: PreRenderedChunk | null = null;
	private preliminaryFileName: PreliminaryFileName | null = null;
	private preliminarySourcemapFileName: PreliminaryFileName | null = null;
	private renderedChunkInfo: RenderedChunk | null = null;
	private renderedDependencies: Map<Chunk | ExternalChunk, ChunkDependency> | null = null;
	private readonly renderedModules: Record<string, RenderedModule> = Object.create(null);
	private sortedExportNames: string[] | null = null;
	private strictFacade = false;
	/** Modules with 'allow-extension' that should have preserved exports within the chunk */
	private allowExtensionModules = new Set<Module>();

	constructor(
		private readonly orderedModules: readonly Module[],
		private readonly inputOptions: NormalizedInputOptions,
		private readonly outputOptions: NormalizedOutputOptions,
		private readonly unsetOptions: ReadonlySet<string>,
		private readonly pluginDriver: PluginDriver,
		private readonly modulesById: ReadonlyMap<string, Module | ExternalModule>,
		private readonly chunkByModule: Map<Module, Chunk>,
		private readonly externalChunkByModule: ReadonlyMap<ExternalModule, ExternalChunk>,
		private readonly facadeChunkByModule: Map<Module, Chunk>,
		private readonly includedNamespaces: Set<Module>,
		private readonly manualChunkAlias: string | null,
		private readonly getPlaceholder: HashPlaceholderGenerator,
		private readonly bundle: OutputBundleWithPlaceholders,
		private readonly inputBase: string,
		private readonly snippets: GenerateCodeSnippets
	) {
		this.execIndex = orderedModules.length > 0 ? orderedModules[0].execIndex : Infinity;
		const chunkModules = new Set(orderedModules);

		for (const module of orderedModules) {
			chunkByModule.set(module, this);
			if (
				module.namespace.included &&
				(!outputOptions.preserveModules ||
					module.info.syntheticNamedExports ||
					importsOrExportsOwnNamespace(module))
			) {
				includedNamespaces.add(module);
			}
			if (this.isEmpty && module.isIncluded()) {
				this.isEmpty = false;
			}
			if (module.info.isEntry || outputOptions.preserveModules) {
				this.entryModules.push(module);
			}
			for (const importer of module.includedDynamicImporters) {
				if (!chunkModules.has(importer)) {
					this.dynamicEntryModules.push(module);
					// Modules with synthetic exports need an artificial namespace for dynamic imports
					if (module.info.syntheticNamedExports) {
						includedNamespaces.add(module);
						this.exports.add(module.namespace);
					}
					// This only needs to run once
					break;
				}
			}
			if (module.implicitlyLoadedAfter.size > 0) {
				this.implicitEntryModules.push(module);
			}
		}
		this.suggestedVariableName = makeLegal(this.generateVariableName());
		this.isManualChunk = manualChunkAlias !== null;
	}

	private static generateFacade(
		inputOptions: NormalizedInputOptions,
		outputOptions: NormalizedOutputOptions,
		unsetOptions: ReadonlySet<string>,
		pluginDriver: PluginDriver,
		modulesById: ReadonlyMap<string, Module | ExternalModule>,
		chunkByModule: Map<Module, Chunk>,
		externalChunkByModule: ReadonlyMap<ExternalModule, ExternalChunk>,
		facadeChunkByModule: Map<Module, Chunk>,
		includedNamespaces: Set<Module>,
		facadedModule: Module,
		facadeName: FacadeName,
		getPlaceholder: HashPlaceholderGenerator,
		bundle: OutputBundleWithPlaceholders,
		inputBase: string,
		snippets: GenerateCodeSnippets
	): Chunk {
		const chunk = new Chunk(
			[],
			inputOptions,
			outputOptions,
			unsetOptions,
			pluginDriver,
			modulesById,
			chunkByModule,
			externalChunkByModule,
			facadeChunkByModule,
			includedNamespaces,
			null,
			getPlaceholder,
			bundle,
			inputBase,
			snippets
		);
		chunk.assignFacadeName(facadeName, facadedModule);
		if (!facadeChunkByModule.has(facadedModule)) {
			facadeChunkByModule.set(facadedModule, chunk);
		}
		for (const dependency of facadedModule.getDependenciesToBeIncluded()) {
			chunk.dependencies.add(
				dependency instanceof Module
					? chunkByModule.get(dependency)!
					: externalChunkByModule.get(dependency)!
			);
		}
		if (
			!chunk.dependencies.has(chunkByModule.get(facadedModule)!) &&
			facadedModule.info.moduleSideEffects &&
			facadedModule.hasEffects()
		) {
			chunk.dependencies.add(chunkByModule.get(facadedModule)!);
		}
		chunk.ensureReexportsAreAvailableForModule(facadedModule);
		chunk.facadeModule = facadedModule;
		chunk.strictFacade = true;
		return chunk;
	}

	canModuleBeFacade(module: Module, exposedVariables: ReadonlySet<Variable>): boolean {
		const moduleExportNamesByVariable = module.getExportNamesByVariable();
		// All exports of this chunk need to be exposed by the candidate module
		for (const exposedVariable of this.exports) {
			if (!moduleExportNamesByVariable.has(exposedVariable)) {
				return false;
			}
		}
		// Additionally, we need to expose namespaces of dynamic entries that are not the facade module and exports from other entry modules
		for (const exposedVariable of exposedVariables) {
			if (!(
				exposedVariable.module === module ||
				moduleExportNamesByVariable.has(exposedVariable) ||
				(exposedVariable instanceof SyntheticNamedExportVariable &&
					moduleExportNamesByVariable.has(exposedVariable.getBaseVariable()))
			)) {
				return false;
			}
		}
		return true;
	}

	finalizeChunk(
		code: string,
		map: SourceMap | null,
		sourcemapFileName: string | null,
		hashesByPlaceholder: Map<string, string>
	): OutputChunk {
		const renderedChunkInfo = this.getRenderedChunkInfo();
		const finalize = (code: string) => replacePlaceholders(code, hashesByPlaceholder);
		const preliminaryFileName = renderedChunkInfo.fileName;
		const fileName = (this.fileName = finalize(preliminaryFileName));
		return {
			...renderedChunkInfo,
			code,
			dynamicImports: renderedChunkInfo.dynamicImports.map(finalize),
			fileName,
			implicitlyLoadedBefore: renderedChunkInfo.implicitlyLoadedBefore.map(finalize),
			importedBindings: Object.fromEntries(
				Object.entries(renderedChunkInfo.importedBindings).map(([fileName, bindings]) => [
					finalize(fileName),
					bindings
				])
			),
			imports: renderedChunkInfo.imports.map(finalize),
			map,
			preliminaryFileName,
			referencedFiles: renderedChunkInfo.referencedFiles.map(finalize),
			sourcemapFileName
		};
	}

	generateExports(): void {
		this.sortedExportNames = null;
		const remainingExports = new Set(this.exports);
		if (
			this.facadeModule !== null &&
			(this.facadeModule.preserveSignature !== false || this.strictFacade)
		) {
			const exportNamesByVariable = this.facadeModule.getExportNamesByVariable();
			for (const [variable, exportNames] of exportNamesByVariable) {
				this.exportNamesByVariable.set(variable, [...exportNames]);
				for (const exportName of exportNames) {
					this.exportsByName.set(exportName, variable);
				}
				remainingExports.delete(variable);
			}
		}

		for (const module of this.allowExtensionModules) {
			const exportNamesByVariable = module.getExportNamesByVariable();
			for (const [variable, exportNames] of exportNamesByVariable) {
				this.exportNamesByVariable.set(variable, [...exportNames]);
				for (const exportName of exportNames) {
					this.exportsByName.set(exportName, variable);
				}
				remainingExports.delete(variable);
			}
		}

		if (this.outputOptions.minifyInternalExports) {
			assignExportsToMangledNames(remainingExports, this.exportsByName, this.exportNamesByVariable);
		} else {
			assignExportsToNames(remainingExports, this.exportsByName, this.exportNamesByVariable);
		}
		if (this.outputOptions.preserveModules || (this.facadeModule && this.facadeModule.info.isEntry))
			this.exportMode = getExportMode(
				this,
				this.outputOptions,
				this.facadeModule!.id,
				this.inputOptions.onLog
			);
	}

	generateFacades(): Chunk[] {
		const facades: Chunk[] = [];
		const entryModules = new Set([...this.entryModules, ...this.implicitEntryModules]);
		const exposedVariables = new Set<Variable>(
			this.dynamicEntryModules.map(({ namespace }) => namespace)
		);

		for (const module of entryModules) {
			if (module.preserveSignature) {
				for (const exportedVariable of module.getExportNamesByVariable().keys()) {
					// We need to expose all entry exports from this chunk
					if (this.chunkByModule.get(exportedVariable.module as Module) === this) {
						exposedVariables.add(exportedVariable);
					}
				}
			}
		}
		for (const module of entryModules) {
			if (module.preserveSignature === 'allow-extension') {
				const canPreserveExports = this.canPreserveModuleExports(module);

				if (
					canPreserveExports &&
					!module.chunkFileNames.size &&
					module.chunkNames.every(({ isUserDefined }) => !isUserDefined)
				) {
					this.allowExtensionModules.add(module);

					if (!this.facadeModule) {
						this.facadeModule = module;
						this.strictFacade = false;
						this.assignFacadeName({}, module, this.outputOptions.preserveModules);
					}
					this.facadeChunkByModule.set(module, this);

					continue;
				}
			}

			const requiredFacades: FacadeName[] = Array.from(
				new Set(
					module.chunkNames.filter(({ isUserDefined }) => isUserDefined).map(({ name }) => name)
				),
				// mapping must run after Set 'name' dedupe
				name => ({
					name
				})
			);
			if (requiredFacades.length === 0 && module.isUserDefinedEntryPoint) {
				requiredFacades.push({});
			}

			requiredFacades.push(...Array.from(module.chunkFileNames, fileName => ({ fileName })));
			if (requiredFacades.length === 0) {
				requiredFacades.push({});
			}
			if (!this.facadeModule) {
				const needsStrictFacade =
					!this.outputOptions.preserveModules &&
					(module.preserveSignature === 'strict' ||
						(module.preserveSignature === 'exports-only' &&
							module.getExportNamesByVariable().size > 0));
				if (!needsStrictFacade || this.canModuleBeFacade(module, exposedVariables)) {
					this.facadeModule = module;
					this.facadeChunkByModule.set(module, this);
					if (module.preserveSignature) {
						this.strictFacade = needsStrictFacade;
					}
					this.assignFacadeName(
						requiredFacades.shift()!,
						module,
						this.outputOptions.preserveModules
					);
				}
			}

			for (const facadeName of requiredFacades) {
				facades.push(
					Chunk.generateFacade(
						this.inputOptions,
						this.outputOptions,
						this.unsetOptions,
						this.pluginDriver,
						this.modulesById,
						this.chunkByModule,
						this.externalChunkByModule,
						this.facadeChunkByModule,
						this.includedNamespaces,
						module,
						facadeName,
						this.getPlaceholder,
						this.bundle,
						this.inputBase,
						this.snippets
					)
				);
			}
		}
		for (const module of this.dynamicEntryModules) {
			if (module.info.syntheticNamedExports) continue;
			if (!this.facadeModule && this.canModuleBeFacade(module, exposedVariables)) {
				this.facadeModule = module;
				this.facadeChunkByModule.set(module, this);
				this.strictFacade = true;
				this.dynamicName =
					getPredefinedChunkNameFromModule(module) ?? getDynamicAliasName(module.rawId);
			} else if (
				this.facadeModule === module &&
				!this.strictFacade &&
				this.canModuleBeFacade(module, exposedVariables)
			) {
				this.strictFacade = true;
			} else if (!this.facadeChunkByModule.get(module)?.strictFacade) {
				this.includedNamespaces.add(module);
				this.exports.add(module.namespace);
			}
		}
		if (!this.outputOptions.preserveModules) {
			this.addNecessaryImportsForFacades();
		}

		return facades;
	}

	private canPreserveModuleExports(module: Module): boolean {
		const exportNamesByVariable = module.getExportNamesByVariable();

		// Check for conflicts - an export name is a conflict if it points to a different module or definition
		for (const [variable, exportNames] of exportNamesByVariable) {
			for (const exportName of exportNames) {
				const existingVariable = this.exportsByName.get(exportName);
				// It's ok if the same export name in two modules references the exact same variable
				if (existingVariable && existingVariable !== variable) {
					return false;
				}
			}
		}

		// No actual conflicts found, add export names for future conflict checks
		for (const [variable, exportNames] of exportNamesByVariable) {
			for (const exportName of exportNames) {
				this.exportsByName.set(exportName, variable);
			}
		}

		return true;
	}

	getChunkName(): string {
		return (this.name ??= this.outputOptions.sanitizeFileName(this.getFallbackChunkName()));
	}

	getExportNames(): string[] {
		return (this.sortedExportNames ??= [...this.exportsByName.keys()].sort());
	}

	getFileName(): string {
		return this.fileName || this.getPreliminaryFileName().fileName;
	}

	getImportPath(importer: string): string {
		return escapeId(
			getImportPath(
				importer,
				this.getFileName(),
				this.outputOptions.format === 'amd' && !this.outputOptions.amd.forceJsExtensionForImports,
				true
			)
		);
	}

	getPreliminaryFileName(): PreliminaryFileName {
		if (this.preliminaryFileName) {
			return this.preliminaryFileName;
		}
		let fileName: string;
		let hashPlaceholder: string | null = null;
		const { chunkFileNames, entryFileNames, file, format, preserveModules } = this.outputOptions;
		if (file) {
			fileName = basename(file);
		} else if (this.fileName === null) {
			const [pattern, patternName] =
				preserveModules || this.facadeModule?.isUserDefinedEntryPoint
					? [entryFileNames, 'output.entryFileNames']
					: [chunkFileNames, 'output.chunkFileNames'];
			fileName = renderNamePattern(
				typeof pattern === 'function' ? pattern(this.getPreRenderedChunkInfo()) : pattern,
				patternName,
				{
					format: () => format,
					hash: size =>
						hashPlaceholder ||
						(hashPlaceholder = this.getPlaceholder(patternName, size || DEFAULT_HASH_SIZE)),
					name: () => this.getChunkName()
				}
			);
			if (!hashPlaceholder) {
				fileName = makeUnique(fileName, this.bundle);
			}
		} else {
			fileName = this.fileName;
		}
		if (!hashPlaceholder) {
			this.bundle[fileName] = FILE_PLACEHOLDER;
		}
		// Caching is essential to not conflict with the file name reservation above
		return (this.preliminaryFileName = { fileName, hashPlaceholder });
	}

	getPreliminarySourcemapFileName(): PreliminaryFileName | null {
		if (this.preliminarySourcemapFileName) {
			return this.preliminarySourcemapFileName;
		}
		const { sourcemapFileNames, format } = this.outputOptions;
		if (!sourcemapFileNames) {
			return null;
		}
		let hashPlaceholder: string | null = null;
		const [pattern, patternName] = [sourcemapFileNames, 'output.sourcemapFileNames'];
		let sourcemapFileName = renderNamePattern(
			typeof pattern === 'function' ? pattern(this.getPreRenderedChunkInfo()) : pattern,
			patternName,
			{
				chunkhash: () => this.getPreliminaryFileName().hashPlaceholder || '',
				format: () => format,
				hash: size =>
					hashPlaceholder ||
					(hashPlaceholder = this.getPlaceholder(patternName, size || DEFAULT_HASH_SIZE)),
				name: () => this.getChunkName()
			}
		);
		if (!hashPlaceholder) {
			sourcemapFileName = makeUnique(sourcemapFileName, this.bundle);
		}
		return (this.preliminarySourcemapFileName = {
			fileName: sourcemapFileName,
			hashPlaceholder
		});
	}

	public getRenderedChunkInfo(): RenderedChunk {
		if (this.renderedChunkInfo) {
			return this.renderedChunkInfo;
		}
		const renderedDependencies = this.getRenderedDependencies();
		return (this.renderedChunkInfo = {
			...this.getPreRenderedChunkInfo(),
			dynamicImports: this.getDynamicDependencies().map(resolveFileName),
			fileName: this.getFileName(),

			implicitlyLoadedBefore: Array.from(this.implicitlyLoadedBefore, resolveFileName),
			importedBindings: getImportedBindingsPerDependency(renderedDependencies, resolveFileName),
			imports: Array.from(renderedDependencies.keys(), resolveFileName),
			modules: this.renderedModules,
			referencedFiles: this.getReferencedFiles()
		});
	}

	getVariableExportName(variable: Variable): string {
		if (this.isNativeNamespace(variable)) {
			return '*';
		}
		return this.exportNamesByVariable.get(variable)![0];
	}

	private isNativeNamespace(variable: Variable): boolean {
		return (
			this.outputOptions.preserveModules &&
			variable instanceof NamespaceVariable &&
			!variable.module.info.syntheticNamedExports
		);
	}

	link(): void {
		this.dependencies = getStaticDependencies(
			this,
			this.orderedModules,
			this.chunkByModule,
			this.externalChunkByModule
		);
		for (const module of this.orderedModules) {
			this.addImplicitlyLoadedBeforeFromModule(module);
			this.setUpChunkImportsAndExportsForModule(module);
		}
	}

	inlineTransitiveImports(): void {
		const { facadeModule, dependencies, outputOptions } = this;
		const { hoistTransitiveImports, preserveModules } = outputOptions;

		// for static and dynamic entry points, add transitive dependencies to this
		// chunk's dependencies to avoid loading latency
		if (hoistTransitiveImports && !preserveModules && facadeModule !== null) {
			for (const dependency of dependencies) {
				if (dependency instanceof Chunk) this.inlineChunkDependencies(dependency);
			}
		}
	}

	async render(): Promise<ChunkRenderResult> {
		const {
			exportMode,
			facadeModule,
			inputOptions: { onLog },
			outputOptions,
			pluginDriver,
			snippets
		} = this;
		const { format, preserveModules } = outputOptions;

		const preliminaryFileName = this.getPreliminaryFileName();
		const preliminarySourcemapFileName = this.getPreliminarySourcemapFileName();
		const {
			accessedGlobals,
			indent,
			magicString: renderedChunk,
			renderedSource,
			usedModules,
			usesTopLevelAwait
		} = this.renderModules(preliminaryFileName.fileName);

		const renderedDependencies = [...this.getRenderedDependencies().values()];
		const renderedExports = exportMode === 'none' ? [] : this.getChunkExportDeclarations(format);
		const renderedExportNames =
			format === 'es' && new Set(renderedExports.map(({ exported }) => exported));
		let hasExports = renderedExports.length > 0;
		let hasDefaultExport = false;
		for (const renderedDependency of renderedDependencies) {
			const { reexports } = renderedDependency;
			if (reexports?.length) {
				hasExports = true;
				if (!hasDefaultExport && reexports.some(reexport => reexport.reexported === 'default')) {
					hasDefaultExport = true;
				}
				if (renderedExportNames) {
					renderedDependency.reexports = reexports.filter(
						({ reexported }) => !renderedExportNames.has(reexported)
					);
				}
			}
		}
		if (!hasDefaultExport) {
			for (const { exported } of renderedExports) {
				if (exported === 'default') {
					hasDefaultExport = true;
					break;
				}
			}
		}

		const fallbackSourceModule =
			outputOptions.sourcemap &&
			usedModules.length === 0 &&
			(renderedDependencies.length > 0 || hasExports)
				? this.orderedModules.find(
						module => !module.excludeFromSourcemap && module.getFirstStatementStart() !== undefined
					)
				: undefined;
		if (fallbackSourceModule) {
			usedModules.push(fallbackSourceModule);
		}
		// Modules with a plugin map take their scopes from it, so only the others
		// need their own. This must run before the first await as another chunk
		// could otherwise change the names of referenced variables.
		const moduleScopes =
			outputOptions.sourcemap && outputOptions.sourcemapScopes
				? collectModuleScopes(
						usedModules.filter(canBeOriginalSource),
						snippets.getPropertyAccess,
						variable => this.containsVariableName(variable)
					)
				: null;
		const { intro, outro, banner, footer } = await createAddons(
			outputOptions,
			pluginDriver,
			this.getRenderedChunkInfo()
		);
		finalisers[format](
			renderedSource,
			{
				accessedGlobals,
				dependencies: renderedDependencies,
				exports: renderedExports,
				hasDefaultExport,
				hasExports,
				id: preliminaryFileName.fileName,
				indent,
				intro,
				isEntryFacade: preserveModules || (facadeModule !== null && facadeModule.info.isEntry),
				isModuleFacade: facadeModule !== null,
				log: onLog,
				namedExportsMode: exportMode !== 'default',
				outro,
				snippets,
				usesTopLevelAwait
			},
			outputOptions
		);
		const magicString = fallbackSourceModule
			? mapWholeChunkToFirstStatement(renderedChunk, fallbackSourceModule)
			: renderedChunk;
		if (banner) magicString.prepend(banner);
		if (format === 'es' || format === 'cjs') {
			const shebang = facadeModule !== null && facadeModule.info.isEntry && facadeModule.shebang;
			if (shebang) {
				magicString.prepend(`#!${shebang}\n`);
			}
		}
		if (footer) magicString.append(footer);

		return {
			chunk: this,
			magicString,
			moduleScopes,
			preliminaryFileName,
			preliminarySourcemapFileName,
			usedModules
		};
	}

	private addImplicitlyLoadedBeforeFromModule(baseModule: Module): void {
		const { chunkByModule, implicitlyLoadedBefore } = this;
		for (const module of baseModule.implicitlyLoadedBefore) {
			const chunk = chunkByModule.get(module);
			if (chunk && chunk !== this) {
				implicitlyLoadedBefore.add(chunk);
			}
		}
	}

	private addNecessaryImportsForFacades() {
		for (const [module, variables] of this.includedReexportsByModule) {
			if (this.includedNamespaces.has(module)) {
				for (const variable of variables) {
					this.imports.add(variable);
				}
			}
		}
	}

	private assignFacadeName(
		{ fileName, name }: FacadeName,
		facadedModule: Module,
		preservePath?: boolean
	): void {
		if (fileName) {
			this.fileName = fileName;
		} else {
			this.inputIndex = facadedModule.inputIndexByEntryName?.get(name ?? null);
			this.name = this.outputOptions.sanitizeFileName(
				name ||
					(preservePath
						? this.getPreserveModulesChunkNameFromModule(facadedModule)
						: getChunkNameFromModule(facadedModule))
			);
		}
	}

	private checkCircularDependencyImport(variable: Variable, importingModule: Module): void {
		const variableModule = variable.module;
		if (variableModule instanceof Module) {
			const exportChunk = this.chunkByModule.get(variableModule);
			let alternativeReexportModule;
			do {
				alternativeReexportModule = importingModule.alternativeReexportModules.get(variable);
				if (alternativeReexportModule) {
					const exportingChunk = this.chunkByModule.get(alternativeReexportModule);
					if (exportingChunk !== exportChunk) {
						this.inputOptions.onLog(
							LOGLEVEL_WARN,
							logCyclicCrossChunkReexport(
								// Namespaces do not have an export name
								variableModule.getExportNamesByVariable().get(variable)?.[0] || '*',
								variableModule.id,
								alternativeReexportModule.id,
								importingModule.id,
								this.outputOptions.preserveModules
							)
						);
					}
					importingModule = alternativeReexportModule;
				}
			} while (alternativeReexportModule);
		}
	}

	private ensureReexportsAreAvailableForModule(module: Module): void {
		const includedReexports: Variable[] = [];
		const map = module.getExportNamesByVariable();
		for (const exportedVariable of map.keys()) {
			const isSynthetic = exportedVariable instanceof SyntheticNamedExportVariable;
			const importedVariable = isSynthetic ? exportedVariable.getBaseVariable() : exportedVariable;
			this.checkCircularDependencyImport(importedVariable, module);
			// When preserving modules, we do not create namespace objects but directly
			// use the actual namespaces, which would be broken by this logic. Modules with
			// synthetic named exports still need a namespace object.
			if (!this.isNativeNamespace(importedVariable)) {
				const exportingModule = importedVariable.module;
				if (exportingModule instanceof Module) {
					const chunk = this.chunkByModule.get(exportingModule);
					if (chunk && chunk !== this) {
						chunk.exports.add(importedVariable);
						includedReexports.push(importedVariable);
						if (isSynthetic) {
							this.imports.add(importedVariable);
						}
					}
				} else if (exportingModule instanceof ExternalModule && importedVariable.included) {
					includedReexports.push(importedVariable);
				}
			}
		}
		if (includedReexports.length > 0) {
			this.includedReexportsByModule.set(module, includedReexports);
		}
	}

	private generateVariableName(): string {
		if (this.manualChunkAlias) {
			return this.manualChunkAlias;
		}
		const moduleForNaming =
			this.entryModules[0] ||
			this.implicitEntryModules[0] ||
			this.dynamicEntryModules[0] ||
			this.orderedModules[this.orderedModules.length - 1];
		if (moduleForNaming) {
			return getChunkNameFromModule(moduleForNaming);
		}
		return 'chunk';
	}

	private getChunkExportDeclarations(format: InternalModuleFormat): ChunkExports {
		const exports: ChunkExports = [];
		for (const exportName of this.getExportNames()) {
			if (isNamespaceExportName(exportName)) continue;

			const variable = this.exportsByName.get(exportName)!;
			if (!(variable instanceof SyntheticNamedExportVariable)) {
				const module = variable.module;
				if (module) {
					const chunk = this.chunkByModule.get(module as Module);
					if (chunk !== this) {
						if (!chunk || format !== 'es') {
							continue;
						}
						const chunkDependency = this.renderedDependencies!.get(chunk)!;
						if (!chunkDependency) {
							continue;
						}
						const { imports, reexports } = chunkDependency;
						const importedByReexported = reexports?.find(
							({ reexported }) => reexported === exportName
						);
						const isImported = imports?.find(
							({ imported }) => imported === importedByReexported?.imported
						);
						if (!isImported) {
							continue;
						}
					}
				}
			}
			let expression = null;
			let hoisted = false;
			let local = variable.getName(this.snippets.getPropertyAccess);
			if (variable instanceof LocalVariable) {
				for (const declaration of variable.declarations) {
					if (
						declaration.parent instanceof FunctionDeclaration ||
						(declaration instanceof ExportDefaultDeclaration &&
							declaration.declaration instanceof FunctionDeclaration)
					) {
						hoisted = true;
						break;
					}
				}
			} else if (variable instanceof SyntheticNamedExportVariable) {
				expression = local;
				if (format === 'es') {
					local = variable.renderName!;
				}
			}

			exports.push({
				exported: exportName,
				expression,
				hoisted,
				local,
				needsLiveBinding:
					(variable.isReassigned &&
						// Function and class declarations cannot be rendered as exports members
						(variable.isId || this.exportNamesByVariable.get(variable)!.length > 1)) ||
					// Pattern bindings are plain locals; a trailing assignment
					// would lose later reassignments.
					(variable.isTargetOfAssignment && cannotBeRenderedAsExportsMember(variable))
			});
		}
		return exports;
	}

	private getDependenciesToBeDeconflicted(
		addNonNamespacesAndInteropHelpers: boolean,
		addDependenciesWithoutBindings: boolean,
		interop: GetInterop
	): DependenciesToBeDeconflicted {
		const dependencies = new Set<Chunk | ExternalChunk>();
		const deconflictedDefault = new Set<ExternalChunk>();
		const deconflictedNamespace = new Set<Chunk | ExternalChunk>();
		for (const variable of [...this.exportNamesByVariable.keys(), ...this.imports]) {
			if (addNonNamespacesAndInteropHelpers || variable.isNamespace) {
				const module = variable.module!;
				if (module instanceof ExternalModule) {
					const chunk = this.externalChunkByModule.get(module)!;
					dependencies.add(chunk);
					if (addNonNamespacesAndInteropHelpers) {
						if (variable.name === 'default') {
							if (defaultInteropHelpersByInteropType[interop(module.id)]) {
								deconflictedDefault.add(chunk);
							}
						} else if (
							variable.isNamespace &&
							namespaceInteropHelpersByInteropType[interop(module.id)] &&
							(this.imports.has(variable) ||
								!this.exportNamesByVariable.get(variable)?.every(isNamespaceExportName))
						) {
							// We only need to deconflict it if the namespace is actually
							// created as a variable, i.e. because it is used internally or
							// because it is reexported as an object
							deconflictedNamespace.add(chunk);
						}
					}
				} else {
					const chunk = this.chunkByModule.get(module)!;
					if (chunk !== this) {
						dependencies.add(chunk);
						if (
							addNonNamespacesAndInteropHelpers &&
							chunk.exportMode === 'default' &&
							variable.isNamespace
						) {
							deconflictedNamespace.add(chunk);
						}
					}
				}
			}
		}
		if (addDependenciesWithoutBindings) {
			for (const dependency of this.dependencies) {
				dependencies.add(dependency);
			}
		}
		return { deconflictedDefault, deconflictedNamespace, dependencies };
	}

	private getDynamicDependencies(): (Chunk | ExternalChunk)[] {
		return this.getIncludedDynamicImports()
			.map(
				resolvedDynamicImport =>
					resolvedDynamicImport.facadeChunk ||
					resolvedDynamicImport.chunk ||
					resolvedDynamicImport.externalChunk ||
					resolvedDynamicImport.resolution
			)
			.filter(
				(resolution): resolution is Chunk | ExternalChunk =>
					resolution !== this &&
					(resolution instanceof Chunk || resolution instanceof ExternalChunk)
			);
	}

	private getDynamicImportStringAndAttributes(
		resolution: ExternalModule | string | null,
		fileName: string,
		dynamicImportAttributes: Record<string, string>
	): [importPath: string, attributes: string | null | true] {
		const { externalImportAttributes } = this.outputOptions;
		const keepExternalImportAttributes =
			['es', 'cjs'].includes(this.outputOptions.format) && externalImportAttributes;
		if (resolution instanceof ExternalModule) {
			const chunk = this.externalChunkByModule.get(resolution)!;
			const dynamicAttributes = chunk.getImportAttributes(this.snippets);
			return [
				`'${chunk.getImportPath(fileName)}'`,
				dynamicAttributes || (keepExternalImportAttributes ? true : null)
			];
		}
		let attributes: string | true | null = null;
		if (keepExternalImportAttributes) {
			attributes =
				dynamicImportAttributes === EMPTY_OBJECT
					? true
					: formatAttributes(dynamicImportAttributes, this.snippets);
		}
		return [resolution || '', attributes];
	}

	private getFallbackChunkName(): string {
		if (this.manualChunkAlias) {
			return this.manualChunkAlias;
		}
		if (this.dynamicName) {
			return this.dynamicName;
		}
		if (this.fileName) {
			return getAliasName(this.fileName);
		}
		return getAliasName(this.orderedModules[this.orderedModules.length - 1].rawId);
	}

	private getImportSpecifiers(): Map<Chunk | ExternalChunk, ImportSpecifier[]> {
		const { interop } = this.outputOptions;
		const importsByDependency = new Map<Chunk | ExternalChunk, ImportSpecifier[]>();
		for (const variable of this.imports) {
			const module = variable.module!;
			let dependency: Chunk | ExternalChunk;
			let imported: string;
			const isSourcePhase =
				module instanceof ExternalModule && (variable as ExternalVariable).isSourcePhase;
			if (module instanceof ExternalModule) {
				dependency = this.externalChunkByModule.get(module)!;
				imported = variable.name;
				if (
					!isSourcePhase &&
					imported !== 'default' &&
					imported !== '*' &&
					interop(module.id) === 'defaultOnly'
				) {
					return error(logUnexpectedNamedImport(module.id, imported, false));
				}
			} else {
				dependency = this.chunkByModule.get(module)!;
				imported = dependency.getVariableExportName(variable);
			}
			getOrCreate(importsByDependency, dependency, getNewArray).push({
				imported,
				local: variable.getName(this.snippets.getPropertyAccess),
				phase: isSourcePhase ? 'source' : 'instance'
			});
		}
		return importsByDependency;
	}

	private getIncludedDynamicImports(): ResolvedDynamicImport[] {
		if (this.includedDynamicImports) {
			return this.includedDynamicImports;
		}
		const includedDynamicImports: ResolvedDynamicImport[] = [];
		for (const module of this.orderedModules) {
			for (const { attributes, node } of module.dynamicImports) {
				if (!node.included) {
					continue;
				}
				const { resolution } = node;
				includedDynamicImports.push(
					resolution instanceof Module
						? {
								attributes,
								chunk: this.chunkByModule.get(resolution)!,
								externalChunk: null,
								facadeChunk: this.facadeChunkByModule.get(resolution),
								node,
								resolution
							}
						: resolution instanceof ExternalModule
							? {
									attributes,
									chunk: null,
									externalChunk: this.externalChunkByModule.get(resolution)!,
									facadeChunk: null,
									node,
									resolution
								}
							: {
									attributes,
									chunk: null,
									externalChunk: null,
									facadeChunk: null,
									node,
									resolution
								}
				);
			}
		}
		return (this.includedDynamicImports = includedDynamicImports);
	}

	getPreRenderedChunkInfo(): PreRenderedChunk {
		if (this.preRenderedChunkInfo) {
			return this.preRenderedChunkInfo;
		}
		const { dynamicEntryModules, facadeModule, implicitEntryModules, orderedModules } = this;
		return (this.preRenderedChunkInfo = {
			exports: this.getExportNames(),
			facadeModuleAttributes: facadeModule ? facadeModule.info.attributes : {},
			facadeModuleId: facadeModule && facadeModule.id,
			facadeModuleRawId: facadeModule ? facadeModule.info.rawId : null,
			isDynamicEntry: dynamicEntryModules.length > 0,
			isEntry: !!facadeModule?.info.isEntry,
			isImplicitEntry: implicitEntryModules.length > 0,
			moduleIds: orderedModules.map(({ id }) => id),
			name: this.getChunkName(),
			type: 'chunk'
		});
	}

	private getPreserveModulesChunkNameFromModule(module: Module): string {
		const predefinedChunkName = getPredefinedChunkNameFromModule(module);
		if (predefinedChunkName) return predefinedChunkName;
		const { preserveModulesRoot, sanitizeFileName } = this.outputOptions;
		const sanitizedId = sanitizeFileName(normalize(module.id.split(QUERY_HASH_REGEX, 1)[0]));
		// The module id was sanitized, so the base must be sanitized as well before
		// comparing paths; otherwise ids containing sanitized characters escape the
		// base via "../" and trip the placeholder validation (#5446).
		const sanitizedBase = sanitizeFileName(this.inputBase);
		const extensionName = extname(sanitizedId);
		const idWithoutExtension = NON_ASSET_EXTENSIONS.has(extensionName)
			? sanitizedId.slice(0, -extensionName.length)
			: sanitizedId;
		if (isAbsolute(idWithoutExtension)) {
			if (preserveModulesRoot && resolve(idWithoutExtension).startsWith(preserveModulesRoot)) {
				return idWithoutExtension.slice(preserveModulesRoot.length).replace(/^[/\\]/, '');
			} else {
				// handle edge case in Windows
				if (sanitizedBase === '/' && idWithoutExtension[0] !== '/') {
					return relative(sanitizedBase, idWithoutExtension.replace(/^[a-zA-Z]:[/\\]/, '/'));
				}
				return relative(sanitizedBase, idWithoutExtension);
			}
		} else {
			return (
				this.outputOptions.virtualDirname.replace(/\/$/, '') + '/' + basename(idWithoutExtension)
			);
		}
	}

	private getReexportSpecifiers(): Map<Chunk | ExternalChunk, ReexportSpecifier[]> {
		const { externalLiveBindings, interop } = this.outputOptions;
		const reexportSpecifiers = new Map<Chunk | ExternalChunk, ReexportSpecifier[]>();
		for (let exportName of this.getExportNames()) {
			let dependency: Chunk | ExternalChunk;
			let imported: string;
			let needsLiveBinding: boolean;
			if (isNamespaceExportName(exportName)) {
				const id = getExternalNamespaceId(exportName);
				if (interop(id) === 'defaultOnly') {
					this.inputOptions.onLog(LOGLEVEL_WARN, logUnexpectedNamespaceReexport(id));
				}
				needsLiveBinding = externalLiveBindings;
				dependency = this.externalChunkByModule.get(this.modulesById.get(id) as ExternalModule)!;
				imported = exportName = '*';
			} else {
				const variable = this.exportsByName.get(exportName)!;
				if (variable instanceof SyntheticNamedExportVariable) continue;
				const module = variable.module!;
				if (module instanceof Module) {
					dependency = this.chunkByModule.get(module)!;
					if (dependency === this) continue;
					imported = dependency.getVariableExportName(variable);
					needsLiveBinding = variable.isReassigned;
				} else {
					dependency = this.externalChunkByModule.get(module)!;
					imported = variable.name;
					if (imported !== 'default' && imported !== '*' && interop(module.id) === 'defaultOnly') {
						return error(logUnexpectedNamedImport(module.id, imported, true));
					}
					needsLiveBinding =
						externalLiveBindings &&
						(imported !== 'default' || isDefaultAProperty(interop(module.id), true));
				}
			}
			getOrCreate(reexportSpecifiers, dependency, getNewArray).push({
				imported,
				needsLiveBinding,
				reexported: exportName
			});
		}
		return reexportSpecifiers;
	}

	private getReferencedFiles(): string[] {
		const referencedFiles = new Set<string>();
		for (const module of this.orderedModules) {
			for (const meta of module.importMetas) {
				const fileName = meta.getReferencedFileName(this.pluginDriver);
				if (fileName) {
					referencedFiles.add(fileName);
				}
			}
		}
		return [...referencedFiles];
	}

	private getRenderedDependencies(): RenderedDependencies {
		if (this.renderedDependencies) {
			return this.renderedDependencies;
		}
		const importSpecifiers = this.getImportSpecifiers();
		const reexportSpecifiers = this.getReexportSpecifiers();
		const renderedDependencies = new Map<Chunk | ExternalChunk, ChunkDependency>();
		const fileName = this.getFileName();
		const boundVariantsByRawId =
			this.outputOptions.format === 'iife' || this.outputOptions.format === 'umd'
				? new Map<string, number>()
				: undefined;
		for (const dependency of this.dependencies) {
			const imports = importSpecifiers.get(dependency) || null;
			const reexports = reexportSpecifiers.get(dependency) || null;
			if (
				imports === null &&
				reexports === null &&
				dependency instanceof ExternalChunk &&
				!dependency.moduleSideEffects &&
				!this.outputOptions.hoistTransitiveImports
			) {
				// A side-effect-free external dependency without imported or
				// re-exported bindings can only be present because chunk assignment
				// placed otherwise unrelated modules into this chunk. When transitive
				// import hoisting is disabled, rendering it would emit a spurious
				// side effect import, see https://github.com/rollup/rollup/issues/6111
				continue;
			}
			renderedDependencies.set(
				dependency,
				this.getRenderedDependency(dependency, imports, reexports, fileName, boundVariantsByRawId)
			);
		}

		return (this.renderedDependencies = renderedDependencies);
	}

	private getRenderedDependency(
		dependency: Chunk | ExternalChunk,
		imports: ImportSpecifier[] | null,
		reexports: ReexportSpecifier[] | null,
		fileName: string,
		boundVariantsByRawId: Map<string, number> | undefined
	): ChunkDependency {
		const namedExportsMode =
			dependency instanceof ExternalChunk || dependency.exportMode !== 'default';
		const importPath = dependency.getImportPath(fileName);
		// Separate source-phase imports from regular imports
		const sourcePhaseImport = imports?.find(index => index.phase === 'source');
		const instanceImports = imports?.filter(index => index.phase !== 'source') ?? null;

		return {
			attributes:
				dependency instanceof ExternalChunk ? dependency.getImportAttributes(this.snippets) : null,
			defaultVariableName: dependency.defaultVariableName,
			globalName:
				boundVariantsByRawId &&
				dependency instanceof ExternalChunk &&
				getGlobalName(
					dependency,
					this.outputOptions.globals,
					(imports || reexports) !== null,
					boundVariantsByRawId,
					this.inputOptions.onLog
				),
			importPath,
			imports: instanceImports && instanceImports.length > 0 ? instanceImports : null,
			isChunk: dependency instanceof Chunk,
			name: dependency.variableName,
			namedExportsMode,
			namespaceVariableName: dependency.namespaceVariableName,
			reexports,
			sourcePhaseImport: sourcePhaseImport?.local
		};
	}

	private inlineChunkDependencies(chunk: Chunk): void {
		for (const dependency of chunk.dependencies) {
			if (this.dependencies.has(dependency)) continue;
			this.dependencies.add(dependency);
			if (dependency instanceof Chunk) {
				this.inlineChunkDependencies(dependency);
			}
		}
	}

	// Namespace objects that can be read before their module ran are created at
	// the top of the chunk. This is computed per chunk as it depends on which
	// modules are part of it.
	private getHoistedNamespaces(): Set<NamespaceVariable> {
		const namespaces: NamespaceVariable[] = [];
		for (const module of this.orderedModules) {
			if (this.includedNamespaces.has(module)) {
				namespaces.push(module.namespace);
			}
		}
		const hoistedNamespaces = new Set<NamespaceVariable>();
		for (const namespace of namespaces) {
			if (namespace.isReferencedEarly() && this.canHoistNamespace(namespace)) {
				hoistedNamespaces.add(namespace);
			}
		}
		// A namespace object that is a member of another namespace object can be
		// read through that object as soon as it is created. Repeat until nothing
		// changes to cover chains of namespaces.
		let hasHoistedNamespace = true;
		while (hasHoistedNamespace) {
			hasHoistedNamespace = false;
			for (const namespace of namespaces) {
				const isNamespaceHoisted = hoistedNamespaces.has(namespace);
				for (const memberNamespace of namespace.getIncludedMemberNamespaces()) {
					if (
						!hoistedNamespaces.has(memberNamespace) &&
						this.chunkByModule.get(memberNamespace.module) === this &&
						(isNamespaceHoisted || namespace.module.execIndex < memberNamespace.module.execIndex) &&
						this.canHoistNamespace(memberNamespace)
					) {
						hoistedNamespaces.add(memberNamespace);
						hasHoistedNamespace = true;
					}
				}
			}
		}
		return hoistedNamespaces;
	}

	// Merged namespaces are read when the namespace object is created. A merged
	// namespace that is rendered as a variable of this chunk does not exist yet
	// at the top of the chunk.
	private canHoistNamespace(namespace: NamespaceVariable): boolean {
		for (const variable of namespace.getMergedNamespaces()) {
			const { module } = getRenderedVariable(variable);
			if (module instanceof Module && this.chunkByModule.get(module) === this) {
				return false;
			}
		}
		return true;
	}

	// Bindings may only name variables this chunk declares or imports: an unused import
	// can resolve to a variable of another chunk.
	private containsVariableName(variable: Variable): boolean {
		const renderedVariable = getRenderedVariable(variable);
		return (
			this.chunkByModule.get(renderedVariable.module as Module) === this ||
			this.imports.has(renderedVariable)
		);
	}

	// This method changes properties on the AST before rendering and must not be async
	private renderModules(fileName: string) {
		const {
			accessedGlobalsByScope,
			dependencies,
			exportNamesByVariable,
			includedNamespaces,
			inputOptions: { onLog },
			isEmpty,
			orderedModules,
			outputOptions,
			pluginDriver,
			renderedModules,
			snippets
		} = this;
		const {
			compact,
			format,
			freeze,
			generatedCode: { symbols },
			importAttributesKey
		} = outputOptions;
		const { _, cnst, n } = snippets;
		this.setDynamicImportResolutions(fileName);
		this.setImportMetaResolutions(fileName);
		this.setIdentifierRenderResolutions();
		const hoistedNamespaces = this.getHoistedNamespaces();

		const magicString = new MagicStringBundle({ separator: `${n}${n}` });
		const indent = getIndentString(orderedModules, outputOptions);
		const usedModules: Module[] = [];
		let hoistedSource = '';
		const accessedGlobals = new Set<string>();

		const renderOptions: RenderOptions = {
			accessedDocumentCurrentScript: false,
			accessedIsNode: false,
			exportNamesByVariable,
			format,
			freeze,
			importAttributesKey,
			indent,
			pluginDriver,
			snippets,
			symbols,
			useOriginalName: null
		};

		let usesTopLevelAwait = false;
		for (const module of orderedModules) {
			let renderedLength = 0;
			let source: MagicString | undefined;
			if (module.isIncluded() || includedNamespaces.has(module)) {
				const rendered = module.render(renderOptions);
				if (
					!renderOptions.accessedDocumentCurrentScript &&
					formatsMaybeAccessDocumentCurrentScript.includes(format)
				) {
					this.accessedGlobalsByScope.get(module.scope)?.delete(DOCUMENT_CURRENT_SCRIPT);
				}
				renderOptions.accessedDocumentCurrentScript = false;
				({ source } = rendered);
				usesTopLevelAwait ||= rendered.usesTopLevelAwait;
				renderedLength = source.length();
				if (renderedLength) {
					if (compact && source.lastLine().includes('//')) source.append('\n');
					magicString.addSource({
						content: source,
						indentExclusionRanges: rendered.indentExclusionRanges
					});
					usedModules.push(module);
				}
				const namespace = module.namespace;
				if (includedNamespaces.has(module)) {
					const isHoisted = hoistedNamespaces.has(namespace);
					const rendered = namespace.renderBlock(renderOptions, isHoisted);
					if (isHoisted) hoistedSource += n + rendered;
					else magicString.addSource(new MagicString(rendered));
				}
				const accessedGlobalVariables = accessedGlobalsByScope.get(module.scope);
				if (accessedGlobalVariables) {
					for (const name of accessedGlobalVariables) {
						accessedGlobals.add(name);
					}
				}
			}
			const { renderedExports, removedExports } = module.getRenderedExports();
			renderedModules[module.id] = {
				attributes: module.info.attributes,
				get code() {
					return source?.toString() ?? null;
				},
				originalLength: module.originalCode.length,
				rawId: module.info.rawId,
				removedExports,
				renderedExports,
				renderedLength
			};
		}

		if (format === 'cjs' && !renderOptions.accessedIsNode) accessedGlobals.delete(IS_NODE);

		if (hoistedSource) magicString.prepend(hoistedSource + n + n);

		if (this.needsExportsShim) {
			magicString.prepend(`${n}${cnst} ${MISSING_EXPORT_SHIM_VARIABLE}${_}=${_}void 0;${n}${n}`);
		}
		const renderedSource = compact ? magicString : magicString.trim();

		if (isEmpty && this.getExportNames().length === 0 && dependencies.size === 0) {
			onLog(LOGLEVEL_WARN, logEmptyChunk(this.getChunkName()));
		}
		return {
			accessedGlobals,
			indent,
			magicString,
			renderedSource,
			usedModules,
			usesTopLevelAwait
		};
	}

	private setDynamicImportResolutions(fileName: string) {
		const { accessedGlobalsByScope, outputOptions, pluginDriver, snippets } = this;
		for (const resolvedDynamicImport of this.getIncludedDynamicImports()) {
			if (resolvedDynamicImport.chunk) {
				const { chunk, facadeChunk, node, resolution } = resolvedDynamicImport;
				if (chunk === this) {
					node.setInternalResolution(resolution.namespace);
				} else {
					node.setExternalResolution(
						(facadeChunk || chunk).exportMode,
						outputOptions,
						snippets,
						pluginDriver,
						accessedGlobalsByScope,
						`'${(facadeChunk || chunk).getImportPath(fileName)}'`,
						!facadeChunk?.strictFacade && chunk.exportNamesByVariable.get(resolution.namespace)![0],
						null,
						this,
						facadeChunk || chunk
					);
				}
			} else {
				const { attributes, node, resolution } = resolvedDynamicImport;
				const [resolutionString, renderedAttributes] = this.getDynamicImportStringAndAttributes(
					resolution,
					fileName,
					attributes
				);
				node.setExternalResolution(
					'external',
					outputOptions,
					snippets,
					pluginDriver,
					accessedGlobalsByScope,
					resolutionString,
					false,
					renderedAttributes,
					this,
					null
				);
			}
		}
	}

	private setIdentifierRenderResolutions() {
		const {
			format,
			generatedCode: { symbols },
			interop,
			preserveModules,
			externalLiveBindings
		} = this.outputOptions;
		// Reset stale render names from previous output renderings of the same
		// module graph. Without this, variables that were renamed during a prior
		// output's import deconfliction (e.g. given a chunk-prefixed
		// `renderBaseName` like `vendor`) would carry that name into the next
		// output, producing invalid identifiers such as `function vendor.foo()`.
		for (const module of this.orderedModules) {
			for (const variable of module.scope.variables.values()) {
				variable.setRenderNames(null, null);
			}
		}
		const syntheticExports = new Set<SyntheticNamedExportVariable>();
		for (const exportName of this.getExportNames()) {
			const exportVariable = this.exportsByName.get(exportName)!;
			if (
				format !== 'es' &&
				format !== 'system' &&
				exportVariable.isReassigned &&
				!exportVariable.isId &&
				!cannotBeRenderedAsExportsMember(exportVariable)
			) {
				exportVariable.setRenderNames('exports', unescapeExportName(exportName));
			} else if (exportVariable instanceof SyntheticNamedExportVariable) {
				syntheticExports.add(exportVariable);
			} else {
				exportVariable.setRenderNames(null, null);
			}
		}
		for (const module of this.orderedModules) {
			if (module.needsExportShim) {
				this.needsExportsShim = true;
				break;
			}
		}
		const usedNames = new Set(RESERVED_USED_NAMES);
		if (this.needsExportsShim) {
			usedNames.add(MISSING_EXPORT_SHIM_VARIABLE);
		}
		if (symbols) {
			usedNames.add('Symbol');
		}

		deconflictChunk(
			this.orderedModules,
			this.getDependenciesToBeDeconflicted(
				format !== 'es' && format !== 'system',
				format === 'amd' || format === 'umd' || format === 'iife',
				interop
			),
			this.imports,
			usedNames,
			format,
			interop,
			preserveModules,
			externalLiveBindings,
			this.chunkByModule,
			this.externalChunkByModule,
			syntheticExports,
			this.exportNamesByVariable,
			this.accessedGlobalsByScope,
			this.includedNamespaces
		);
	}

	private setImportMetaResolutions(fileName: string) {
		const {
			accessedGlobalsByScope,
			includedNamespaces,
			orderedModules,
			outputOptions: { format }
		} = this;
		for (const module of orderedModules) {
			for (const importMeta of module.importMetas) {
				importMeta.setResolution(format, accessedGlobalsByScope, fileName);
			}
			if (includedNamespaces.has(module)) {
				module.namespace.prepare(accessedGlobalsByScope);
			}
		}
	}

	private setUpChunkImportsAndExportsForModule(module: Module): void {
		const moduleImports = new Set(module.includedImports);
		// we need to make all namespace variables available for rendering the namespace object
		if (this.includedNamespaces.has(module)) {
			for (const variable of module.getExportedVariablesByName().values()) {
				if (variable.included) {
					moduleImports.add(variable);
				}
			}
		}
		for (const importedVariable of moduleImports) {
			const variable = getRenderedVariable(importedVariable);
			const chunk = this.chunkByModule.get(variable.module as Module);
			if (chunk !== this) {
				this.imports.add(variable);
				if (variable.module instanceof Module) {
					this.checkCircularDependencyImport(variable, module);
					// When preserving modules, we do not create namespace objects but directly
					// use the actual namespaces, which would be broken by this logic. Modules with
					// synthetic named exports still need a namespace object.
					if (!this.isNativeNamespace(variable)) {
						chunk!.exports.add(variable);
					}
				}
			}
		}
		if (
			this.includedNamespaces.has(module) ||
			(module.info.isEntry && module.preserveSignature !== false) ||
			module.includedDynamicImporters.some(importer => this.chunkByModule.get(importer) !== this)
		) {
			this.ensureReexportsAreAvailableForModule(module);
		}
		for (const {
			node: { included, resolution }
		} of module.dynamicImports) {
			if (
				included &&
				resolution instanceof Module &&
				this.chunkByModule.get(resolution) === this &&
				!this.includedNamespaces.has(resolution)
			) {
				this.includedNamespaces.add(resolution);
				this.ensureReexportsAreAvailableForModule(resolution);
			}
		}
	}
}

function mapWholeChunkToFirstStatement(
	renderedChunk: MagicStringBundle,
	module: Module
): MagicStringBundle {
	const sourceCode = module.magicString.original;
	const firstStatementStart = module.getFirstStatementStart()!;
	const fallbackSource = new MagicString(sourceCode, { filename: module.id })
		.remove(0, firstStatementStart)
		.overwrite(firstStatementStart, sourceCode.length, renderedChunk.toString());
	return new MagicStringBundle().addSource(fallbackSource);
}

function getRenderedVariable(variable: Variable): Variable {
	if (variable instanceof ExportDefaultVariable) {
		variable = variable.getOriginalVariable();
	}
	if (variable instanceof SyntheticNamedExportVariable) {
		variable = variable.getBaseVariable();
	}
	return variable;
}

function getChunkNameFromModule(module: Module): string {
	return getPredefinedChunkNameFromModule(module) ?? getAliasName(module.rawId);
}

function cannotBeRenderedAsExportsMember(variable: Variable): boolean {
	return (
		isDeclaredInDestructuringPattern(variable) ||
		isDeclaredInMultiDeclaratorSingleStatement(variable)
	);
}

function importsOrExportsOwnNamespace(module: Module): boolean {
	for (const { module: importedModule, name } of module.importDescriptions.values()) {
		if (importedModule === module && name === '*') {
			return true;
		}
	}
	for (const variable of module.getExportedVariablesByName().values()) {
		const baseVariable =
			variable instanceof ExportDefaultVariable ? variable.getOriginalVariable() : variable;
		if (baseVariable === module.namespace) {
			return true;
		}
	}
	return false;
}

function isDeclaredInDestructuringPattern(variable: Variable): boolean {
	return (
		variable instanceof LocalVariable &&
		variable.declarations.some(
			declaration =>
				declaration instanceof Identifier && declaration.isDeclarationInDestructuringPattern()
		)
	);
}

function isDeclaredInMultiDeclaratorSingleStatement(variable: Variable): boolean {
	return (
		variable instanceof LocalVariable &&
		(variable.declarations as Identifier[]).some(declaration => {
			const declarator = declaration.parent;
			if (!(declarator instanceof VariableDeclarator) || declarator.id !== declaration) {
				return false;
			}
			const declarationNode = declarator.parent;
			return (
				declarationNode instanceof VariableDeclaration &&
				declarationNode.declarations.length > 1 &&
				declarationNode.isInSingleStatementPosition()
			);
		})
	);
}

function getPredefinedChunkNameFromModule(module: Module): string {
	return (
		module.chunkNames.find(({ isUserDefined }) => isUserDefined)?.name ?? module.chunkNames[0]?.name
	);
}

function getImportedBindingsPerDependency(
	renderedDependencies: RenderedDependencies,
	resolveFileName: (dependency: Chunk | ExternalChunk) => string
): Record<string, string[]> {
	const importedBindingsPerDependency: Record<string, string[]> = {};
	for (const [dependency, declaration] of renderedDependencies) {
		const specifiers = new Set<string>();
		if (declaration.imports) {
			for (const { imported } of declaration.imports) {
				specifiers.add(imported);
			}
		}
		if (declaration.reexports) {
			for (const { imported } of declaration.reexports) {
				specifiers.add(imported);
			}
		}
		importedBindingsPerDependency[resolveFileName(dependency)] = [...specifiers];
	}
	return importedBindingsPerDependency;
}

const QUERY_HASH_REGEX = /[#?]/;

const resolveFileName = (dependency: Chunk | ExternalChunk): string => dependency.getFileName();
