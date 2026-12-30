import type * as ast from './ast-types.js';

export type { ast };
export const VERSION: string;

// utils
export type NullValue = null | undefined | void;
export type MaybeArray<T> = T | T[];
type MaybePromise<T> = T | Promise<T>;

export type PartialNull<T> = {
	[P in keyof T]: T[P] | null;
};

export interface RollupError extends RollupLog {
	name?: string | undefined;
	stack?: string | undefined;
	watchFiles?: string[] | undefined;
}

export interface RollupLog {
	binding?: string | undefined;
	cause?: unknown | undefined;
	code?: string | undefined;
	exporter?: string | undefined;
	frame?: string | undefined;
	hook?: string | undefined;
	id?: string | undefined;
	ids?: string[] | undefined;
	loc?: {
		column: number;
		file?: string | undefined;
		line: number;
	};
	message: string;
	meta?: any | undefined;
	names?: string[] | undefined;
	originalMessage?: string | undefined;
	plugin?: string | undefined;
	pluginCode?: unknown | undefined;
	pos?: number | undefined;
	reexporter?: string | undefined;
	stack?: string | undefined;
	url?: string | undefined;
}

export type LogLevel = 'warn' | 'info' | 'debug';
export type LogLevelOption = LogLevel | 'silent';

export type SourceMapSegment =
	[number] | [number, number, number, number] | [number, number, number, number, number];

export interface ExistingDecodedSourceMap {
	file?: string | undefined;
	readonly mappings: SourceMapSegment[][];
	names: string[];
	ranges?: string[] | undefined;
	scopes?: (string | null)[] | undefined;
	sourceRoot?: string | undefined;
	sources: (string | null)[];
	sourcesContent?: (string | null)[] | undefined;
	version: number;
	x_google_ignoreList?: number[] | undefined;
}

export interface ExistingRawSourceMap {
	file?: string | undefined;
	mappings: string;
	names: string[];
	ranges?: string[] | undefined;
	scopes?: (string | null)[] | undefined;
	sourceRoot?: string | undefined;
	sources: (string | null)[];
	sourcesContent?: (string | null)[] | undefined;
	version: number;
	x_google_ignoreList?: number[] | undefined;
}

export type DecodedSourceMapOrMissing =
	| {
			missing: true;
			plugin: string;
	  }
	| (ExistingDecodedSourceMap & { missing?: false | undefined });

export interface SourceMap {
	file?: string | undefined;
	mappings: string;
	names: string[];
	ranges?: string[] | undefined;
	scopes?: (string | null)[] | undefined;
	sources: string[];
	sourcesContent?: (string | null)[] | undefined;
	version: number;
	debugId?: string | undefined;
	toString(): string;
	toUrl(): string;
}

export type SourceMapInput =
	ExistingRawSourceMap | IndexSourceMap | string | null | { mappings: '' };

export interface IndexSourceMap {
	file?: string | undefined;
	sections: {
		map: ExistingRawSourceMap | IndexSourceMap;
		offset: { column: number; line: number };
	}[];
	version: number;
}

export type UniqueModuleId = string | { rawId: string; attributes?: Record<string, string> };

export interface ModuleOptions {
	meta: CustomPluginOptions;
	moduleSideEffects: boolean | 'no-treeshake';
	syntheticNamedExports: boolean | string;
}

export interface SourceDescription extends Partial<PartialNull<ModuleOptions>> {
	ast?: ast.Program | undefined;
	code: string;
	map?: SourceMapInput | undefined;
}

export interface ModuleSource {
	astBuffer: Uint8Array;
	code: string;
	// note if plugins use this.cache to opt-out of transform caching
	customTransformCache: boolean;
	// False means the transform did not read the map. Undefined means the old cache did not track it.
	loadSourcemap?:
		| Pick<ExistingRawSourceMap, 'mappings' | 'names' | 'sourceRoot' | 'sources' | 'sourcesContent'>
		| false
		| null
		| undefined;
	originalCode: string;
	originalSourcemap: ExistingDecodedSourceMap | null;
	resolvedIds?: ResolvedIdMap;
	safeVariableNames: Record<string, string> | null;
	sourcemapChain: DecodedSourceMapOrMissing[];
	transformDependencies: string[];
	transformFiles?: EmittedFile[] | undefined;
}

export interface CachedModule extends ModuleSource, ModuleOptions {
	attributes: Record<string, string>;
	dependencies: string[];
	id: string;
	rawId: string;
	resolvedIds: ResolvedIdMap;
}

export interface PluginCache {
	delete(id: string): boolean;
	get<T = any>(id: string): T;
	has(id: string): boolean;
	set<T = any>(id: string, value: T): void;
}

export type LoggingFunction = (log: RollupLog | string | (() => RollupLog | string)) => void;

export interface MinimalPluginContext {
	debug: LoggingFunction;
	error: (error: RollupError | string) => never;
	info: LoggingFunction;
	meta: PluginContextMeta;
	warn: LoggingFunction;
}

export interface EmittedAsset {
	fileName?: string | undefined;
	name?: string | undefined;
	needsCodeReference?: boolean | undefined;
	originalFileName?: string | null | undefined;
	source?: string | Uint8Array | undefined;
	type: 'asset';
}

export interface EmittedChunk {
	fileName?: string | undefined;
	id: UniqueModuleId;
	attributes?: Record<string, string>;
	implicitlyLoadedAfterOneOf?: UniqueModuleId[] | undefined;
	importer?: UniqueModuleId | undefined;
	name?: string | undefined;
	preserveSignature?: PreserveEntrySignaturesOption | undefined;
	type: 'chunk';
}

export interface EmittedPrebuiltChunk {
	code: string;
	exports?: string[] | undefined;
	fileName: string;
	map?: SourceMap | undefined;
	sourcemapFileName?: string | undefined;
	type: 'prebuilt-chunk';
}

export type EmittedFile = EmittedAsset | EmittedChunk | EmittedPrebuiltChunk;

export type EmitFile = (emittedFile: EmittedFile) => string;

export interface ModuleInfo extends ModuleOptions {
	attributes: Record<string, string>;
	ast: ast.LazyNode<ast.Program> | null;
	code: string | null;
	dynamicImporters: readonly string[];
	dynamicallyImportedIdResolutions: readonly ResolvedImport[];
	dynamicallyImportedIds: readonly string[];
	exportedBindings: Record<string, string[]> | null;
	exports: string[] | null;
	safeVariableNames: Record<string, string> | null;
	hasDefaultExport: boolean | null;
	id: string;
	implicitlyLoadedAfterOneOf: readonly string[];
	implicitlyLoadedBefore: readonly string[];
	importedIdResolutions: readonly ResolvedImport[];
	importedIds: readonly string[];
	importers: readonly string[];
	isEntry: boolean;
	isExternal: boolean;
	isIncluded: boolean | null;
	rawId: string;
}

export type GetModuleInfo = (moduleId: UniqueModuleId) => ModuleInfo | null;

// eslint-disable-next-line @typescript-eslint/consistent-indexed-object-style -- this is an interface so that it can be extended by plugins
export interface CustomPluginOptions {
	[plugin: string]: any;
}

export type LoggingFunctionWithPosition = (
	log: RollupLog | string | (() => RollupLog | string),
	pos?: number | { column: number; line: number }
) => void;

// declare AbortSignal here for environments without DOM lib or @types/node
declare global {
	// eslint-disable-next-line @typescript-eslint/no-empty-object-type
	interface AbortSignal {}
}

/**
 * Edits code and generates a sourcemap for it. All positions refer to the
 * original code. This is a typed subset of magic-string's
 * [`MagicString`](https://github.com/Rich-Harris/magic-string) class.
 */
export interface CodeEditor {
	append: (content: string) => CodeEditor;
	appendLeft: (index: number, content: string) => CodeEditor;
	appendRight: (index: number, content: string) => CodeEditor;
	generateMap: (options?: CodeEditorMapOptions) => SourceMap;
	hasChanged: () => boolean;
	indent: {
		(options?: CodeEditorIndentOptions): CodeEditor;
		(indentString?: string, options?: CodeEditorIndentOptions): CodeEditor;
	};
	move: (start: number, end: number, index: number, affinity?: 'left' | 'right') => CodeEditor;
	overwrite: (
		start: number,
		end: number,
		content: string,
		options?: { contentOnly?: boolean; storeName?: boolean }
	) => CodeEditor;
	readonly original: string;
	prepend: (content: string) => CodeEditor;
	prependLeft: (index: number, content: string) => CodeEditor;
	prependRight: (index: number, content: string) => CodeEditor;
	remove: (start: number, end: number) => CodeEditor;
	slice: (start?: number, end?: number) => string;
	toString: () => string;
	trim: (charType?: string) => CodeEditor;
	trimEnd: (charType?: string) => CodeEditor;
	trimLines: () => CodeEditor;
	trimStart: (charType?: string) => CodeEditor;
	update: (
		start: number,
		end: number,
		content: string,
		options?: { overwrite?: boolean; storeName?: boolean }
	) => CodeEditor;
}

export interface CodeEditorIndentOptions {
	exclude?: [number, number] | [number, number][];
	indentStart?: boolean;
}

export interface CodeEditorOptions {
	/**
	 * Whether maps generated by the editor additionally include the scopes of the
	 * original code, so that debuggers can show scope information for the edited
	 * code. The variables of each scope are listed without bindings, so debuggers
	 * cannot show their values.
	 *
	 * `'auto'` includes them when the map can become the bottom-most map of its
	 * module: in the `load` hook and in the `transform` hook as long as no
	 * sourcemap exists for the module yet. Everywhere else - later transform maps,
	 * other hooks and the standalone parsers - they are omitted. `true` and `false`
	 * override this everywhere. Generating the scopes takes several times as long
	 * as generating the map itself.
	 */
	scopes?: boolean | 'auto';
}

export interface CodeEditorMapOptions {
	file?: string;
	/**
	 * Deliberately not offered: the granularity is chosen by how the editor was
	 * created, and per-character mappings are also much slower.
	 */
	hires?: never;
	includeContent?: boolean;
	source?: string;
}

export interface ParseOptions {
	allowReturnOutsideFunction?: boolean;
	/**
	 * Not supported here, as asynchronous parsing changes the result: use
	 * `parseAstAsync`, or `PluginParseOptions` with `this.parse`.
	 */
	async?: never;
	/**
	 * Additionally return a `CodeEditor`. Use this type when the flag is a runtime
	 * boolean, in which case the result is a union of both shapes. A
	 * `CodeEditorOptions` object decides whether the generated maps include
	 * scopes.
	 */
	codeEditor?: boolean | CodeEditorOptions;
	jsx?: boolean;
}

export interface PluginParseOptions extends Omit<ParseOptions, 'async'> {
	/**
	 * Return a promise for the result; native builds parse on a different
	 * thread. Defaults to `false` until a future major version makes it the
	 * default.
	 */
	async?: boolean;
}

export interface CodeEditorParseResult<Ast> {
	ast: Ast;
	codeEditor: CodeEditor;
}

export type ParseResult<Ast> = Ast | CodeEditorParseResult<Ast>;

export interface PluginParse {
	(
		input: string,
		options: PluginParseOptions & { async: true; codeEditor: true | CodeEditorOptions }
	): Promise<CodeEditorParseResult<ast.Program>>;
	(
		input: string,
		options: PluginParseOptions & { async: true; codeEditor?: false }
	): Promise<ast.Program>;
	(
		input: string,
		options: PluginParseOptions & { async?: false; codeEditor: true | CodeEditorOptions }
	): CodeEditorParseResult<ast.Program>;
	(
		input: string,
		options?: PluginParseOptions & { async?: false; codeEditor?: false }
	): ast.Program;
	(input: string, options: PluginParseOptions & { async: true }): Promise<ParseResult<ast.Program>>;
	(
		input: string,
		options: PluginParseOptions & { codeEditor?: false }
	): ast.Program | Promise<ast.Program>;
	(input: string, options?: PluginParseOptions & { async?: false }): ParseResult<ast.Program>;
	(
		input: string,
		options?: PluginParseOptions
	): ParseResult<ast.Program> | Promise<ParseResult<ast.Program>>;
}

export interface ParseAst {
	(
		input: string,
		options: ParseOptions & { codeEditor: true | CodeEditorOptions }
	): CodeEditorParseResult<ast.Program>;
	(input: string, options?: ParseOptions & { codeEditor?: false }): ast.Program;
	(input: string, options?: ParseOptions): ParseResult<ast.Program>;
}

export interface ParseAstAsync {
	(
		input: string,
		options: ParseOptions & { codeEditor: true | CodeEditorOptions }
	): Promise<CodeEditorParseResult<ast.Program>>;
	(input: string, options?: ParseOptions & { codeEditor?: false }): Promise<ast.Program>;
	(input: string, options?: ParseOptions): Promise<ParseResult<ast.Program>>;
}

export type DeserializeAst = (
	buffer: /*browser: Uint8Array */ Buffer | Uint8Array /*browser*/
) => ast.AstNode;

export interface ParseLazyAst {
	(
		input: string,
		options: ParseOptions & { codeEditor: true | CodeEditorOptions }
	): CodeEditorParseResult<ast.LazyNode<ast.Program>>;
	(input: string, options?: ParseOptions & { codeEditor?: false }): ast.LazyNode<ast.Program>;
	(input: string, options?: ParseOptions): ParseResult<ast.LazyNode<ast.Program>>;
}

export interface ParseLazyAstAsync {
	(
		input: string,
		options: ParseOptions & { codeEditor: true | CodeEditorOptions }
	): Promise<CodeEditorParseResult<ast.LazyNode<ast.Program>>>;
	(
		input: string,
		options?: ParseOptions & { codeEditor?: false }
	): Promise<ast.LazyNode<ast.Program>>;
	(input: string, options?: ParseOptions): Promise<ParseResult<ast.LazyNode<ast.Program>>>;
}

export type DeserializeLazyAst = (
	buffer: /*browser: Uint8Array */ Buffer | Uint8Array /*browser*/
) => ast.LazyNode<ast.AstNode>;

export type SerializeAst = (node: ast.AstNode) => /*browser: Uint8Array; */ Buffer; /*browser*/

export interface ParseAndWalkApi {
	/**
	 * The editor for the walked code. Only present when parseAndWalk is called with
	 * a `codeEditor` option.
	 */
	codeEditor?: CodeEditor;
	/**
	 * Call this function to parse all child nodes of the current node.
	 * This function returns once all children are parsed and their callbacks
	 * have been executed.
	 */
	parseChildren: () => void;
	/**
	 * Call this function to skip parsing the children of the current node.
	 */
	skipChildren: () => void;
	/**
	 * The scope the current node lives in. Only present when parseAndWalk is
	 * called with `{ collectScopes: true }`.
	 */
	scope?: ParseAndWalkScope;
}

export interface ParseAndWalkScope {
	/**
	 * Returns true if the name is declared in this scope or any parent scope.
	 */
	contains: (name: string) => boolean;
	/**
	 * The zero-based end offset of the scope in the parsed code, like the
	 * position of an AST node.
	 */
	end: number;
	/**
	 * The kind of scope.
	 */
	kind: 'block' | 'catch' | 'class' | 'function' | 'module';
	/**
	 * The name of the function or class that creates the scope, `null` for
	 * other scopes and for anonymous functions.
	 */
	name: string | null;
	/**
	 * The surrounding scope, `null` for the module scope.
	 */
	parent: ParseAndWalkScope | null;
	/**
	 * The zero-based start offset of the scope in the parsed code, like the
	 * position of an AST node.
	 */
	start: number;
	/**
	 * The names declared directly in this scope, in declaration order.
	 */
	variables: readonly string[];
}

export interface ParseAndWalkOptions extends ParseOptions {
	/**
	 * Additionally track which identifiers are declared in which scope.
	 */
	collectScopes?: boolean;
}

export type ParseAndWalkHandler<
	T extends ast.AstNode = ast.AstNode,
	Api extends ParseAndWalkApi = ParseAndWalkApi
> = (node: ast.LazyNode<T>, api: Api) => void;

export type ParseAndWalkVisitors<Api extends ParseAndWalkApi = ParseAndWalkApi> = {
	[K in keyof ast.AstNodeTypeMap]?: ParseAndWalkHandler<ast.AstNodeTypeMap[K], Api>;
};

export interface ParseAndWalk {
	(
		input: string,
		visitors: ParseAndWalkVisitors<ParseAndWalkApi & { codeEditor: CodeEditor }>,
		options: ParseAndWalkOptions & { codeEditor: true | CodeEditorOptions }
	): Promise<{ codeEditor: CodeEditor }>;
	(
		input: string,
		visitors: ParseAndWalkVisitors,
		options?: ParseAndWalkOptions & { codeEditor?: false }
	): Promise<void>;
	(
		input: string,
		visitors: ParseAndWalkVisitors,
		options?: ParseAndWalkOptions
	): Promise<void | { codeEditor: CodeEditor }>;
}

export interface PluginContext extends MinimalPluginContext {
	addWatchFile: (id: string) => void;
	cache: PluginCache;
	/**
	 * Creates a `CodeEditor` for code that was not parsed. Generated maps contain
	 * a mapping at every word start and every non-word character in unedited
	 * code and no sourcemap scopes.
	 */
	createCodeEditor: (code: string) => CodeEditor;
	debug: LoggingFunction;
	emitFile: EmitFile;
	error: (error: RollupError | string) => never;
	fs: RollupFsModule;
	getFileName: (fileReferenceId: string) => string;
	getModuleIds: () => IterableIterator<string>;
	getModuleInfo: GetModuleInfo;
	getWatchFiles: () => string[];
	info: LoggingFunction;
	load: (
		options: {
			id: UniqueModuleId;
			attributes?: Record<string, string> | null;
			resolveDependencies?: boolean;
		} & Partial<PartialNull<ModuleOptions>>
	) => Promise<ModuleInfo>;
	parse: PluginParse;
	parseAndWalk: ParseAndWalk;
	resolve: (
		source: string,
		importer?: UniqueModuleId,
		options?: {
			attributes?: Record<string, string>;
			custom?: CustomPluginOptions;
			/** @deprecated Provide a UniqueModuleId for importer instead. */
			importerAttributes?: Record<string, string>;
			isEntry?: boolean;
			skipSelf?: boolean;
		}
	) => Promise<ResolvedId | null>;
	setAssetSource: (assetReferenceId: string, source: string | Uint8Array) => void;
	warn: LoggingFunction;
}

export interface PluginContextMeta {
	rollupVersion: string;
	watchMode: boolean;
}

export type StringOrRegExp = string | RegExp;

export type StringFilter<Value = StringOrRegExp> =
	| MaybeArray<Value>
	| {
			include?: MaybeArray<Value> | undefined;
			exclude?: MaybeArray<Value> | undefined;
	  };

export interface HookFilter {
	id?: StringFilter | undefined;
	code?: StringFilter | undefined;
}

export interface ResolvedId extends ModuleOptions {
	external: boolean | 'absolute';
	/** The resolved module id without import attributes */
	id: string;
	attributes: Record<string, string>;
	resolvedBy: string;
}

export interface ResolvedImport extends ResolvedId {
	/** The module id of the imported module, which also encodes its import attributes */
	id: string;
	/** The resolved id of the imported module without import attributes */
	rawId: string;
}

export type ResolvedIdMap = Record<string, ResolvedImport>;

export interface PartialResolvedId extends Partial<PartialNull<ModuleOptions>> {
	/**
	 * Import attributes for the resolved module. For a plain `id`, defaults to the import attributes; pass an empty object to clear them. For a composite `id`, provided attributes must match the encoded attributes.
	 */
	attributes?: Record<string, string>;
	external?: boolean | 'absolute' | 'relative' | undefined;
	/**
	 * The resolved module id. Composite ids like `moduleInfo.id` are normalized to their raw id and attributes; any `rawId` property is ignored.
	 */
	id: string;
	resolvedBy?: string | undefined;
}

export type ResolveIdResult = string | NullValue | false | PartialResolvedId;

export type ResolveIdHook = (
	this: PluginContext,
	source: string,
	importer: string | undefined,
	options: {
		attributes: Record<string, string>;
		custom?: CustomPluginOptions;
		importerAttributes: Record<string, string>;
		importerRawId?: string;
		isEntry: boolean;
	}
) => ResolveIdResult;

export type ShouldTransformCachedModuleHook = (
	this: PluginContext,
	options: {
		ast: ast.LazyNode<ast.Program>;
		attributes: Record<string, string>;
		code: string;
		id: string;
		rawId: string;
		meta: CustomPluginOptions;
		moduleSideEffects: boolean | 'no-treeshake';
		resolvedSources: ResolvedIdMap;
		syntheticNamedExports: boolean | string;
	}
) => boolean | NullValue;

export type IsExternal = (
	source: string,
	importer: string | undefined,
	isResolved: boolean,
	options: {
		attributes: Record<string, string>;
		importerAttributes: Record<string, string>;
		importerRawId?: string;
	}
) => boolean;

export type HasModuleSideEffects = (id: string, external: boolean) => boolean;

export type LoadResult = SourceDescription | string | NullValue;

export type LoadHook = (
	this: PluginContext,
	id: string,
	options: {
		rawId: string;
		attributes: Record<string, string>;
	}
) => LoadResult;

export interface TransformPluginContext extends PluginContext {
	debug: LoggingFunctionWithPosition;
	error: (error: RollupError | string, pos?: number | { column: number; line: number }) => never;
	getCombinedSourcemap: () => SourceMap;
	info: LoggingFunctionWithPosition;
	warn: LoggingFunctionWithPosition;
}

export type TransformResult = string | NullValue | Partial<SourceDescription>;

export type TransformHook = (
	this: TransformPluginContext,
	code: string,
	id: string,
	options: {
		rawId: string;
		attributes: Record<string, string>;
	}
) => TransformResult;

export type ModuleParsedHook = (this: PluginContext, info: ModuleInfo) => void;

export type RenderChunkHook = (
	this: PluginContext,
	code: string,
	chunk: RenderedChunk,
	options: NormalizedOutputOptions,
	meta: { chunks: Record<string, RenderedChunk> }
) => { code: string; map?: SourceMapInput } | string | NullValue;

export type ResolveDynamicImportHook = (
	this: PluginContext,
	specifier: string | ast.Expression,
	importer: string,
	options: {
		attributes: Record<string, string>;
		importerRawId: string;
		importerAttributes: Record<string, string>;
	}
) => ResolveIdResult;

export type ResolveImportMetaHook = (
	this: PluginContext,
	property: string | null,
	options: {
		chunkId: string;
		format: InternalModuleFormat;
		moduleId: string;
		moduleRawId: string;
		moduleAttributes: Record<string, string>;
	}
) => string | NullValue;

export type ResolveFileUrlHook = (
	this: PluginContext,
	options: {
		chunkId: string;
		fileName: string;
		format: InternalModuleFormat;
		moduleId: string;
		moduleRawId: string;
		moduleAttributes: Record<string, string>;
		referenceId: string;
		relativePath: string;
	}
) => string | NullValue;

export type AddonHookFunction = (
	this: PluginContext,
	chunk: RenderedChunk
) => string | Promise<string>;
export type AddonHook = string | AddonHookFunction;

export type ChangeEvent = 'create' | 'update' | 'delete';
export type WatchChangeHook = (
	this: PluginContext,
	id: string,
	change: { event: ChangeEvent }
) => void;

/**
 * use this type for plugin annotation
 * @example
 * ```ts
 * interface Options {
 * ...
 * }
 * const myPlugin: PluginImpl<Options> = (options = {}) => { ... }
 * ```
 */
export type PluginImpl<O extends object = object, A = any> = (options?: O) => Plugin<A>;

export type OutputBundle = Record<string, OutputAsset | OutputChunk>;

export type PreRenderedChunkWithFileName = PreRenderedChunk & { fileName: string };

export interface ImportedInternalChunk {
	type: 'internal';
	fileName: string;
	resolvedImportPath: string;
	chunk: PreRenderedChunk;
}

export interface ImportedExternalChunk {
	type: 'external';
	fileName: string;
	resolvedImportPath: string;
}

export type DynamicImportTargetChunk = ImportedInternalChunk | ImportedExternalChunk;

export interface FunctionPluginHooks {
	augmentChunkHash: (this: PluginContext, chunk: RenderedChunk) => string | void;
	buildEnd: (this: PluginContext, error?: Error) => void;
	buildStart: (this: PluginContext, options: NormalizedInputOptions) => void;
	closeBundle: (this: PluginContext, error?: Error) => void;
	closeWatcher: (this: PluginContext) => void;
	generateBundle: (
		this: PluginContext,
		options: NormalizedOutputOptions,
		bundle: OutputBundle,
		isWrite: boolean
	) => void;
	load: LoadHook;
	moduleParsed: ModuleParsedHook;
	onLog: (this: MinimalPluginContext, level: LogLevel, log: RollupLog) => boolean | NullValue;
	options: (this: MinimalPluginContext, options: InputOptions) => InputOptions | NullValue;
	outputOptions: (this: PluginContext, options: OutputOptions) => OutputOptions | NullValue;
	renderChunk: RenderChunkHook;
	renderDynamicImport: (
		this: PluginContext,
		options: {
			customResolution: string | null;
			format: InternalModuleFormat;
			moduleId: string;
			moduleRawId: string;
			moduleAttributes: Record<string, string>;
			targetModuleId: string | null;
			targetModuleRawId: string | null;
			targetModuleAttributes: Record<string, string>;
			chunk: PreRenderedChunkWithFileName;
			targetChunk: PreRenderedChunkWithFileName | null;
			getTargetChunkImports: () => DynamicImportTargetChunk[] | null;
		}
	) => { left: string; right: string } | NullValue;
	renderError: (this: PluginContext, error?: Error) => void;
	renderStart: (
		this: PluginContext,
		outputOptions: NormalizedOutputOptions,
		inputOptions: NormalizedInputOptions
	) => void;
	resolveDynamicImport: ResolveDynamicImportHook;
	resolveFileUrl: ResolveFileUrlHook;
	resolveId: ResolveIdHook;
	resolveImportMeta: ResolveImportMetaHook;
	shouldTransformCachedModule: ShouldTransformCachedModuleHook;
	transform: TransformHook;
	watchChange: WatchChangeHook;
	writeBundle: (
		this: PluginContext,
		options: NormalizedOutputOptions,
		bundle: OutputBundle
	) => void;
}

export type OutputPluginHooks =
	| 'augmentChunkHash'
	| 'generateBundle'
	| 'outputOptions'
	| 'renderChunk'
	| 'renderDynamicImport'
	| 'renderError'
	| 'renderStart'
	| 'resolveFileUrl'
	| 'resolveImportMeta'
	| 'writeBundle';

export type InputPluginHooks = Exclude<keyof FunctionPluginHooks, OutputPluginHooks>;

export type SyncPluginHooks =
	| 'augmentChunkHash'
	| 'onLog'
	| 'outputOptions'
	| 'renderDynamicImport'
	| 'resolveFileUrl'
	| 'resolveImportMeta';

export type AsyncPluginHooks = Exclude<keyof FunctionPluginHooks, SyncPluginHooks>;

export type FirstPluginHooks =
	| 'load'
	| 'renderDynamicImport'
	| 'resolveDynamicImport'
	| 'resolveFileUrl'
	| 'resolveId'
	| 'resolveImportMeta'
	| 'shouldTransformCachedModule';

export type SequentialPluginHooks =
	| 'augmentChunkHash'
	| 'generateBundle'
	| 'onLog'
	| 'options'
	| 'outputOptions'
	| 'renderChunk'
	| 'transform';

export type ParallelPluginHooks = Exclude<
	keyof FunctionPluginHooks | AddonHooks,
	FirstPluginHooks | SequentialPluginHooks
>;

export type AddonHooks = 'banner' | 'footer' | 'intro' | 'outro';

type MakeAsync<Function_> = Function_ extends (
	this: infer This,
	...parameters: infer Arguments
) => infer Return
	? (this: This, ...parameters: Arguments) => Return | Promise<Return>
	: never;

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export type ObjectHook<T, O = {}> = T | ({ handler: T; order?: 'pre' | 'post' | null } & O);

export type HookFilterExtension<K extends keyof FunctionPluginHooks> = K extends 'transform'
	? { filter?: HookFilter | undefined }
	: K extends 'load'
		? { filter?: Pick<HookFilter, 'id'> | undefined }
		: K extends 'resolveId'
			? { filter?: { id?: StringFilter<RegExp> | undefined } } | undefined
			: // eslint-disable-next-line @typescript-eslint/no-empty-object-type
				{};

export type PluginHooks = {
	[K in keyof FunctionPluginHooks]: ObjectHook<
		K extends AsyncPluginHooks ? MakeAsync<FunctionPluginHooks[K]> : FunctionPluginHooks[K],
		// eslint-disable-next-line @typescript-eslint/no-empty-object-type
		HookFilterExtension<K> & (K extends ParallelPluginHooks ? { sequential?: boolean } : {})
	>;
};

export interface OutputPlugin
	extends
		Partial<{ [K in OutputPluginHooks]: PluginHooks[K] }>,
		Partial<Record<AddonHooks, ObjectHook<AddonHook>>> {
	cacheKey?: string | undefined;
	name: string;
	version?: string | undefined;
}

export interface Plugin<A = any> extends OutputPlugin, Partial<PluginHooks> {
	// for inter-plugin communication
	api?: A | undefined;
}

export type JsxPreset = 'react' | 'react-jsx' | 'preserve' | 'preserve-react';

export type NormalizedJsxOptions =
	NormalizedJsxPreserveOptions | NormalizedJsxClassicOptions | NormalizedJsxAutomaticOptions;

interface NormalizedJsxPreserveOptions {
	factory: string | null;
	fragment: string | null;
	importSource: string | null;
	mode: 'preserve';
}

interface NormalizedJsxClassicOptions {
	factory: string;
	fragment: string;
	importSource: string | null;
	mode: 'classic';
}

interface NormalizedJsxAutomaticOptions {
	factory: string;
	importSource: string | null;
	jsxImportSource: string;
	mode: 'automatic';
}

export type JsxOptions = Partial<NormalizedJsxOptions> & {
	preset?: JsxPreset | undefined;
};

export type TreeshakingPreset = 'smallest' | 'safest' | 'recommended';

export interface NormalizedTreeshakingOptions {
	annotations: boolean;
	correctVarValueBeforeDeclaration: boolean;
	manualPureFunctions: readonly string[];
	moduleSideEffects: HasModuleSideEffects;
	propertyReadSideEffects: boolean | 'always';
	tryCatchDeoptimization: boolean;
	unknownGlobalSideEffects: boolean;
}

export interface TreeshakingOptions extends Partial<
	Omit<NormalizedTreeshakingOptions, 'moduleSideEffects'>
> {
	moduleSideEffects?: ModuleSideEffectsOption | undefined;
	preset?: TreeshakingPreset | undefined;
}

interface ManualChunkMeta {
	getModuleIds: () => IterableIterator<string>;
	getModuleInfo: GetModuleInfo;
}

export type GetManualChunk = (id: string, meta: ManualChunkMeta) => string | NullValue;

export type ExternalOption =
	| (string | RegExp)[]
	| string
	| RegExp
	| ((...parameters: Parameters<IsExternal>) => boolean | NullValue);

export type GlobalsOption =
	| Record<string, string>
	| ((name: string, options: { attributes: Record<string, string> }) => string);

export type InputOption = string | string[] | Record<string, string>;

export type ManualChunksOption = Record<string, UniqueModuleId[]> | GetManualChunk;

export type LogHandlerWithDefault = (
	level: LogLevel,
	log: RollupLog,
	defaultHandler: LogOrStringHandler
) => void;

export type LogOrStringHandler = (level: LogLevel | 'error', log: RollupLog | string) => void;

export type LogHandler = (level: LogLevel, log: RollupLog) => void;

export type ModuleSideEffectsOption = boolean | 'no-external' | string[] | HasModuleSideEffects;

export type PreserveEntrySignaturesOption = false | 'strict' | 'allow-extension' | 'exports-only';

export type SourcemapPathTransformOption = (
	relativeSourcePath: string,
	sourcemapPath: string
) => string;

export type SourcemapIgnoreListOption = (
	relativeSourcePath: string,
	sourcemapPath: string
) => boolean;

export type InputPluginOption = MaybePromise<Plugin | NullValue | false | InputPluginOption[]>;

export interface InputOptions {
	cache?: boolean | RollupCache | undefined;
	context?: string | undefined;
	experimentalCacheExpiry?: number | undefined;
	experimentalLogSideEffects?: boolean | undefined;
	external?: ExternalOption | undefined;
	fs?: RollupFsModule | undefined;
	input?: InputOption | undefined;
	jsx?: false | JsxPreset | JsxOptions | undefined;
	logLevel?: LogLevelOption | undefined;
	makeAbsoluteExternalsRelative?: boolean | 'ifRelativeSource' | undefined;
	maxParallelFileOps?: number | undefined;
	moduleContext?: ((id: string) => string | NullValue) | Record<string, string> | undefined;
	onLog?: LogHandlerWithDefault | undefined;
	onwarn?: WarningHandlerWithDefault | undefined;
	perf?: boolean | undefined;
	plugins?: InputPluginOption | undefined;
	preserveEntrySignatures?: PreserveEntrySignaturesOption | undefined;
	preserveSymlinks?: boolean | undefined;
	shimMissingExports?: boolean | undefined;
	strictDeprecations?: boolean | undefined;
	treeshake?: boolean | TreeshakingPreset | TreeshakingOptions | undefined;
	watch?: WatcherOptions | false | undefined;
}

export interface InputOptionsWithPlugins extends InputOptions {
	plugins: Plugin[];
}

export interface NormalizedInputOptions {
	cache: false | undefined | RollupCache;
	context: string;
	experimentalCacheExpiry: number;
	experimentalLogSideEffects: boolean;
	external: IsExternal;
	fs: RollupFsModule;
	input: string[] | Record<string, string>;
	jsx: false | NormalizedJsxOptions;
	logLevel: LogLevelOption;
	makeAbsoluteExternalsRelative: boolean | 'ifRelativeSource';
	maxParallelFileOps: number;
	moduleContext: (id: string) => string;
	onLog: LogHandler;
	perf: boolean;
	plugins: Plugin[];
	preserveEntrySignatures: PreserveEntrySignaturesOption;
	preserveSymlinks: boolean;
	shimMissingExports: boolean;
	strictDeprecations: boolean;
	treeshake: false | NormalizedTreeshakingOptions;
}

export type InternalModuleFormat = 'amd' | 'cjs' | 'es' | 'iife' | 'system' | 'umd';
export type ImportAttributesKey = 'with' | 'assert';

export type ModuleFormat = InternalModuleFormat | 'commonjs' | 'esm' | 'module' | 'systemjs';

type GeneratedCodePreset = 'es5' | 'es2015';

export interface NormalizedGeneratedCodeOptions {
	arrowFunctions: boolean;
	constBindings: boolean;
	objectShorthand: boolean;
	reservedNamesAsProps: boolean;
	symbols: boolean;
}

interface GeneratedCodeOptions extends Partial<NormalizedGeneratedCodeOptions> {
	preset?: GeneratedCodePreset | undefined;
}

export type OptionsPaths =
	| Record<string, string>
	| ((id: string, options: { attributes: Record<string, string> }) => string);

export type InteropType = 'compat' | 'auto' | 'esModule' | 'default' | 'defaultOnly';

export type GetInterop = (id: string | null) => InteropType;

export type AmdOptions = (
	| {
			autoId?: false | undefined;
			id: string;
	  }
	| {
			autoId: true;
			basePath?: string | undefined;
			id?: undefined;
	  }
	| {
			autoId?: false | undefined;
			id?: undefined;
	  }
) & {
	define?: string | undefined;
	forceJsExtensionForImports?: boolean | undefined;
};

export type NormalizedAmdOptions = (
	| {
			autoId: false;
			id?: string | undefined;
	  }
	| {
			autoId: true;
			basePath: string;
	  }
) & {
	define: string;
	forceJsExtensionForImports: boolean;
};

type AddonFunction = (chunk: RenderedChunk) => string | Promise<string>;

export type OutputPluginOption = MaybePromise<
	OutputPlugin | NullValue | false | OutputPluginOption[]
>;

export type HashCharacters = 'base64' | 'base36' | 'hex';

export interface OutputOptions {
	amd?: AmdOptions | undefined;
	assetFileNames?: string | ((chunkInfo: PreRenderedAsset) => string) | undefined;
	banner?: string | AddonFunction | undefined;
	chunkFileNames?: string | ((chunkInfo: PreRenderedChunk) => string) | undefined;
	compact?: boolean | undefined;
	// only required for bundle.write
	dir?: string | undefined;
	dynamicImportInCjs?: boolean | undefined;
	entryFileNames?: string | ((chunkInfo: PreRenderedChunk) => string) | undefined;
	esModule?: boolean | 'if-default-prop' | undefined;
	experimentalMinChunkSize?: number | undefined;
	exports?: 'default' | 'named' | 'none' | 'auto' | undefined;
	extend?: boolean | undefined;
	externalImportAttributes?: boolean | undefined;
	externalLiveBindings?: boolean | undefined;
	// only required for bundle.write
	file?: string | undefined;
	footer?: string | AddonFunction | undefined;
	format?: ModuleFormat | undefined;
	freeze?: boolean | undefined;
	generatedCode?: GeneratedCodePreset | GeneratedCodeOptions | undefined;
	globals?: GlobalsOption | undefined;
	hashCharacters?: HashCharacters | undefined;
	hoistTransitiveImports?: boolean | undefined;
	/** @deprecated Only needed for environments that do not support the "with" keyword. */
	importAttributesKey?: ImportAttributesKey | undefined;
	indent?: string | boolean | undefined;
	inlineDynamicImports?: boolean | undefined;
	interop?: InteropType | GetInterop | undefined;
	intro?: string | AddonFunction | undefined;
	manualChunks?: ManualChunksOption | undefined;
	minifyInternalExports?: boolean | undefined;
	name?: string | undefined;
	noConflict?: boolean | undefined;
	onlyExplicitManualChunks?: boolean | undefined;
	outro?: string | AddonFunction | undefined;
	paths?: OptionsPaths | undefined;
	plugins?: OutputPluginOption | undefined;
	preserveModules?: boolean | undefined;
	preserveModulesRoot?: string | undefined;
	reexportProtoFromExternal?: boolean | undefined;
	sanitizeFileName?: boolean | ((fileName: string) => string) | undefined;
	sourcemap?: boolean | 'inline' | 'hidden' | undefined;
	sourcemapBaseUrl?: string | undefined;
	sourcemapExcludeSources?: boolean | undefined;
	sourcemapFile?: string | undefined;
	sourcemapFileNames?: string | ((chunkInfo: PreRenderedChunk) => string) | undefined;
	sourcemapIgnoreList?: boolean | SourcemapIgnoreListOption | undefined;
	sourcemapPathTransform?: SourcemapPathTransformOption | undefined;
	sourcemapDebugIds?: boolean | undefined;
	sourcemapScopes?: boolean | undefined;
	strict?: boolean | undefined;
	systemNullSetters?: boolean | undefined;
	validate?: boolean | undefined;
	virtualDirname?: string | undefined;
}

export interface NormalizedOutputOptions {
	amd: NormalizedAmdOptions;
	assetFileNames: string | ((chunkInfo: PreRenderedAsset) => string);
	banner: AddonFunction;
	chunkFileNames: string | ((chunkInfo: PreRenderedChunk) => string);
	compact: boolean;
	dir: string | undefined;
	dynamicImportInCjs: boolean;
	entryFileNames: string | ((chunkInfo: PreRenderedChunk) => string);
	esModule: boolean | 'if-default-prop';
	experimentalMinChunkSize: number;
	exports: 'default' | 'named' | 'none' | 'auto';
	extend: boolean;
	externalImportAttributes: boolean;
	externalLiveBindings: boolean;
	file: string | undefined;
	footer: AddonFunction;
	format: InternalModuleFormat;
	freeze: boolean;
	generatedCode: NormalizedGeneratedCodeOptions;
	globals: GlobalsOption;
	hashCharacters: HashCharacters;
	hoistTransitiveImports: boolean;
	/** @deprecated Only needed for environments that do not support the "with" keyword. */
	importAttributesKey: ImportAttributesKey;
	indent: true | string;
	inlineDynamicImports: boolean;
	interop: GetInterop;
	intro: AddonFunction;
	manualChunks: ManualChunksOption;
	minifyInternalExports: boolean;
	name: string | undefined;
	noConflict: boolean;
	onlyExplicitManualChunks: boolean;
	outro: AddonFunction;
	paths: OptionsPaths;
	plugins: OutputPlugin[];
	preserveModules: boolean;
	preserveModulesRoot: string | undefined;
	reexportProtoFromExternal: boolean;
	sanitizeFileName: ((fileName: string) => string) & { isDefaultImplementation?: boolean };
	sourcemap: boolean | 'inline' | 'hidden';
	sourcemapBaseUrl: string | undefined;
	sourcemapExcludeSources: boolean;
	sourcemapFile: string | undefined;
	sourcemapFileNames: string | ((chunkInfo: PreRenderedChunk) => string) | undefined;
	sourcemapIgnoreList: SourcemapIgnoreListOption;
	sourcemapPathTransform: SourcemapPathTransformOption | undefined;
	sourcemapDebugIds: boolean;
	sourcemapScopes: boolean;
	strict: boolean;
	systemNullSetters: boolean;
	validate: boolean;
	virtualDirname: string;
}

export type WarningHandlerWithDefault = (
	warning: RollupLog,
	defaultHandler: LoggingFunction
) => void;

export type SerializedTimings = Record<string, [number, number, number]>;

export interface PreRenderedAsset {
	/** @deprecated Use "names" instead. */
	name: string | undefined;
	names: string[];
	/** @deprecated Use "originalFileNames" instead. */
	originalFileName: string | null;
	originalFileNames: string[];
	source: string | Uint8Array;
	type: 'asset';
}

export interface OutputAsset extends PreRenderedAsset {
	fileName: string;
	needsCodeReference: boolean;
}

export interface RenderedModule {
	readonly code: string | null;
	originalLength: number;
	removedExports: string[];
	renderedExports: string[];
	renderedLength: number;
	rawId: string;
	attributes: Record<string, string>;
}

export interface PreRenderedChunk {
	exports: string[];
	facadeModuleId: string | null;
	facadeModuleRawId: string | null;
	facadeModuleAttributes: Record<string, string>;
	isDynamicEntry: boolean;
	isEntry: boolean;
	isImplicitEntry: boolean;
	moduleIds: string[];
	name: string;
	type: 'chunk';
}

export interface RenderedChunk extends PreRenderedChunk {
	dynamicImports: string[];
	fileName: string;
	implicitlyLoadedBefore: string[];
	importedBindings: Record<string, string[]>;
	imports: string[];
	modules: Record<string, RenderedModule>;
	referencedFiles: string[];
}

export interface OutputChunk extends RenderedChunk {
	code: string;
	map: SourceMap | null;
	sourcemapFileName: string | null;
	preliminaryFileName: string;
}

export type SerializablePluginCache = Record<string, [number, any]>;

export interface RollupCache {
	modules: CachedModule[];
	plugins?: Record<string, SerializablePluginCache>;
}

export interface RollupOutput {
	output: [OutputChunk, ...(OutputChunk | OutputAsset)[]];
}

export interface RollupBuild {
	cache: RollupCache | undefined;
	close: () => Promise<void>;
	closed: boolean;
	[Symbol.asyncDispose](): Promise<void>;
	generate: (outputOptions: OutputOptions) => Promise<RollupOutput>;
	getTimings?: (() => SerializedTimings) | undefined;
	watchFiles: string[];
	write: (options: OutputOptions) => Promise<RollupOutput>;
}

export interface RollupOptions extends InputOptions {
	// This is included for compatibility with config files but ignored by rollup.rollup
	output?: OutputOptions | OutputOptions[] | undefined;
}

export interface MergedRollupOptions extends InputOptionsWithPlugins {
	output: OutputOptions[];
}

export function rollup(options: RollupOptions): Promise<RollupBuild>;

export type RollupWatchHooks = 'onError' | 'onStart' | 'onBundleStart' | 'onBundleEnd' | 'onEnd';

export type MatchFunction = (value: string, stats?: any) => boolean;

export interface MatcherObject {
	path: string;
	recursive?: boolean;
}

export type Matcher = string | RegExp | MatchFunction | MatcherObject;

export interface ChokidarOptions {
	alwaysStat?: boolean | undefined;
	atomic?: boolean | number | undefined;
	awaitWriteFinish?:
		| boolean
		| {
				pollInterval?: number | undefined;
				stabilityThreshold?: number | undefined;
		  }
		| undefined;
	backend?: 'auto' | 'native' | 'native-recursive' | 'polling' | undefined;
	/** @deprecated Use "pollingBinaryInterval" instead. */
	binaryInterval?: number | undefined;
	cwd?: string | undefined;
	depth?: number | undefined;
	followSymlinks?: boolean | undefined;
	ignoreInitial?: boolean | undefined;
	ignorePermissionErrors?: boolean | undefined;
	ignored?: Matcher | Matcher[] | undefined;
	/** @deprecated Use "pollingInterval" instead. */
	interval?: number | undefined;
	persistent?: boolean | undefined;
	pollingBinaryInterval?: number | undefined;
	pollingInterval?: number | undefined;
	/** @deprecated Use `backend: "polling"` instead. */
	usePolling?: boolean | undefined;
}

export interface WatcherOptions {
	allowInputInsideOutputPath?: boolean | undefined;
	buildDelay?: number | undefined;
	chokidar?: ChokidarOptions | undefined;
	clearScreen?: boolean | undefined;
	exclude?: string | RegExp | (string | RegExp)[] | undefined;
	include?: string | RegExp | (string | RegExp)[] | undefined;
	skipWrite?: boolean | undefined;
	onInvalidate?: ((id: string) => void) | undefined;
}

export interface RollupWatchOptions extends InputOptions {
	output?: OutputOptions | OutputOptions[] | undefined;
	watch?: WatcherOptions | false | undefined;
}

export type AwaitedEventListener<
	T extends Record<string, (...parameters: any) => any>,
	K extends keyof T
> = (...parameters: Parameters<T[K]>) => void | Promise<void>;

export interface AwaitingEventEmitter<T extends Record<string, (...parameters: any) => any>> {
	close(): Promise<void>;
	emit<K extends keyof T>(event: K, ...parameters: Parameters<T[K]>): Promise<unknown>;
	/**
	 * Removes an event listener.
	 */
	off<K extends keyof T>(event: K, listener: AwaitedEventListener<T, K>): this;
	/**
	 * Registers an event listener that will be awaited before Rollup continues.
	 * All listeners are invoked and awaited in parallel. Rollup waits until all
	 * of them have settled and then throws the first rejection, if any.
	 */
	on<K extends keyof T>(event: K, listener: AwaitedEventListener<T, K>): this;
	/**
	 * Registers an event listener like `on`. Listeners are removed automatically
	 * when removeListenersForCurrentRun is called, which happens right before
	 * each rebuild, after the changes that triggered it were announced.
	 */
	onCurrentRun<K extends keyof T>(
		event: K,
		listener: (...parameters: Parameters<T[K]>) => Promise<ReturnType<T[K]>>
	): this;
	removeAllListeners(): this;
	removeListenersForCurrentRun(): this;
}

export type RollupWatcherEvent =
	| { code: 'START' }
	| { code: 'BUNDLE_START'; input?: InputOption | undefined; output: readonly string[] }
	| {
			code: 'BUNDLE_END';
			duration: number;
			input?: InputOption | undefined;
			output: readonly string[];
			result: RollupBuild;
	  }
	| { code: 'END' }
	| { code: 'ERROR'; error: RollupError; result: RollupBuild | null };

export type RollupWatcher = AwaitingEventEmitter<{
	change: (id: string, change: { event: ChangeEvent }) => void;
	close: () => void;
	event: (event: RollupWatcherEvent) => void;
	restart: () => void;
}>;

export function watch(config: RollupWatchOptions | RollupWatchOptions[]): RollupWatcher;

export function defineConfig(options: RollupOptions): RollupOptions;
export function defineConfig(options: RollupOptions[]): RollupOptions[];
export function defineConfig(optionsFunction: RollupOptionsFunction): RollupOptionsFunction;

export function definePlugin<Arguments extends any[], A = any>(
	pluginFactory: (...parameters: Arguments) => Plugin<A>
): (...parameters: Arguments) => Plugin<A>;

export type RollupOptionsFunction = (
	commandLineArguments: Record<string, any>
) => MaybePromise<RollupOptions | RollupOptions[]>;

export interface RollupFsModule {
	appendFile(
		path: string,
		data: string | Uint8Array,
		options?: {
			encoding?: BufferEncoding | null;
			mode?: string | number;
			flag?: string | number;
		}
	): Promise<void>;

	chmod(path: string, mode: string | number): Promise<void>;

	copyFile(source: string, destination: string, mode?: number): Promise<void>;

	mkdir(
		path: string,
		options?: { recursive?: boolean; mode?: string | number }
	): Promise<string | void>;

	mkdtemp(prefix: string): Promise<string>;

	readdir(path: string, options?: { withFileTypes?: false }): Promise<string[]>;
	readdir(path: string, options?: { withFileTypes: true }): Promise<RollupDirectoryEntry[]>;

	readFile(
		path: string,
		options?: { encoding?: null; flag?: string | number; signal?: AbortSignal } | null
	): Promise<Uint8Array>;
	readFile(
		path: string,
		options:
			BufferEncoding | { encoding: BufferEncoding; flag?: string | number; signal?: AbortSignal }
	): Promise<string>;

	realpath(path: string): Promise<string>;

	rename(oldPath: string, newPath: string): Promise<void>;

	rm(path: string, options?: { force?: boolean; recursive?: boolean }): Promise<void>;

	stat(path: string): Promise<RollupFileStats>;

	lstat(path: string): Promise<RollupFileStats>;

	unlink(path: string): Promise<void>;

	writeFile(
		path: string,
		data: string | Uint8Array,
		options?: {
			encoding?: BufferEncoding | null;
			mode?: string | number;
			flag?: string | number;
		}
	): Promise<void>;
}

export type BufferEncoding =
	'ascii' | 'utf8' | 'utf16le' | 'ucs2' | 'base64' | 'base64url' | 'latin1' | 'binary' | 'hex';

export interface RollupDirectoryEntry {
	isFile(): boolean;
	isDirectory(): boolean;
	isSymbolicLink(): boolean;
	name: string;
}

export interface RollupFileStats {
	isFile(): boolean;
	isDirectory(): boolean;
	isSymbolicLink(): boolean;
	size: number;
	mtime: Date;
	ctime: Date;
	atime: Date;
	birthtime: Date;
}
