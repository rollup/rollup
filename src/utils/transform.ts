import MagicString, { SourceMap } from 'magic-string';
import { parseAsync } from '../../native';
import type Module from '../Module';
import type {
	DecodedSourceMapOrMissing,
	EmittedFile,
	ExistingDecodedSourceMap,
	LoggingFunctionWithPosition,
	ModuleSource,
	NormalizedInputOptions,
	Plugin,
	PluginContext,
	RollupError,
	SourceDescription,
	SourceMapInput,
	TransformPluginContext,
	TransformResult
} from '../rollup/types';
import { serializeAst } from './astToBuffer';
import { collapseSourcemap, isOriginalCode } from './collapseSourcemaps';
import { decodedSourcemap, getLoadSourcemapForCache } from './decodedSourcemap';
import { LOGLEVEL_WARN } from './logging';
import {
	augmentCodeLocation,
	error,
	logInvalidSetAssetSourceCall,
	logNoTransformMapOrAstWithoutCode,
	logPluginError,
	warnDeprecation
} from './logs';
import { normalizeLog } from './options/options';
import { createParseAndWalk } from './parseAndWalk';
import { createParse } from './parseAst';
import { getTrackedPluginCache } from './PluginCache';
import type { PluginDriver } from './PluginDriver';
import { URL_TRANSFORM } from './urls';

export default async function transform(
	source: SourceDescription,
	loadSourcemap: ExistingDecodedSourceMap | null,
	module: Module,
	pluginDriver: PluginDriver,
	options: NormalizedInputOptions
): Promise<ModuleSource> {
	const id = module.id;
	const sourcemapChain: DecodedSourceMapOrMissing[] = [];

	let originalSourcemap = loadSourcemap;
	let cachedLoadSourcemap: ModuleSource['loadSourcemap'] = false;
	const originalCode = source.code;
	let ast = source.ast;
	const transformDependencies: string[] = [];
	const emittedFiles: EmittedFile[] = [];
	let customTransformCache = false;
	const useCustomTransformCache = () => (customTransformCache = true);
	let pluginName = '';
	let currentSource = source.code;

	// Scopes only reach the bundle for the bottom-most map of a module, so only
	// maps that can become that map pay for them by default.
	const getScopesDefault = () => isOriginalCode(originalSourcemap, sourcemapChain);
	const parse = createParse(getScopesDefault);
	const parseAndWalk = createParseAndWalk(getScopesDefault, false);

	function transformReducer(
		this: PluginContext,
		previousCode: string,
		result: TransformResult,
		plugin: Plugin
	): string {
		let code: string;
		let map: SourceMapInput | undefined;
		if (typeof result === 'string') {
			code = result;
			ast = undefined;
		} else if (result && typeof result === 'object') {
			module.updateOptions(result);
			if (result.code == null) {
				if (result.map || result.ast) {
					options.onLog(LOGLEVEL_WARN, logNoTransformMapOrAstWithoutCode(plugin.name));
				}
				return previousCode;
			}
			if ((result as any).attributes) {
				warnDeprecation(
					'Returning attributes from the "transform" hook is deprecated.',
					URL_TRANSFORM,
					true,
					options
				);
			}
			({ code, map, ast } = result);
		} else {
			return previousCode;
		}

		// strict null check allows 'null' maps to not be pushed to the chain,
		// while 'undefined' gets the missing map warning
		if (map !== null) {
			sourcemapChain.push(
				decodedSourcemap(typeof map === 'string' ? JSON.parse(map) : map) || {
					missing: true,
					plugin: plugin.name
				}
			);
		}

		currentSource = code;

		return code;
	}

	const getLogHandler =
		(handler: LoggingFunctionWithPosition): LoggingFunctionWithPosition =>
		(log, pos) => {
			log = normalizeLog(log);
			if (pos != null) augmentCodeLocation(log, pos, currentSource, id);
			log.id = id;
			log.hook = 'transform';
			handler(log);
		};

	let code: string;

	try {
		code = await pluginDriver.hookReduceArg0(
			'transform',
			[
				currentSource,
				id,
				{
					attributes: module.info.attributes,
					rawId: module.info.rawId
				}
			],
			transformReducer,
			(pluginContext, plugin): TransformPluginContext => {
				pluginName = plugin.name;
				return {
					...pluginContext,
					addWatchFile(id: string) {
						transformDependencies.push(id);
						pluginContext.addWatchFile(id);
					},
					cache: customTransformCache
						? pluginContext.cache
						: getTrackedPluginCache(pluginContext.cache, useCustomTransformCache),
					debug: getLogHandler(pluginContext.debug),
					emitFile(emittedFile: EmittedFile) {
						emittedFiles.push(emittedFile);
						return pluginDriver.emitFile(emittedFile);
					},
					error(
						error_: RollupError | string,
						pos?: number | { column: number; line: number }
					): never {
						if (typeof error_ === 'string') error_ = { message: error_ };
						if (pos != null) augmentCodeLocation(error_, pos, currentSource, id);
						error_.id = id;
						error_.hook = 'transform';
						return pluginContext.error(error_);
					},
					getCombinedSourcemap() {
						if (cachedLoadSourcemap === false && options.cache !== false && !customTransformCache) {
							cachedLoadSourcemap = loadSourcemap && getLoadSourcemapForCache(loadSourcemap);
						}
						const combinedMap = collapseSourcemap(
							id,
							originalCode,
							originalSourcemap,
							sourcemapChain,
							options.onLog
						);
						if (!combinedMap) {
							const magicString = new MagicString(originalCode);
							return magicString.generateMap({
								hires: 'boundary',
								includeContent: true,
								source: id
							});
						}
						if (originalSourcemap !== combinedMap) {
							originalSourcemap = combinedMap;
							sourcemapChain.length = 0;
						}
						const sourceMap = new SourceMap({
							...combinedMap,
							sourcesContent: combinedMap.sourcesContent!
						});
						if (combinedMap.scopes) {
							Object.assign(
								sourceMap,
								combinedMap.ranges
									? { ranges: combinedMap.ranges, scopes: combinedMap.scopes }
									: { scopes: combinedMap.scopes }
							);
						}
						return sourceMap;
					},
					info: getLogHandler(pluginContext.info),
					parse,
					parseAndWalk,
					setAssetSource() {
						return this.error(logInvalidSetAssetSourceCall());
					},
					warn: getLogHandler(pluginContext.warn)
				};
			}
		);
	} catch (error_: any) {
		return error(logPluginError(error_, pluginName, { hook: 'transform', id }));
	}

	if (
		!customTransformCache && // files emitted by a transform hook need to be emitted again if the hook is skipped
		emittedFiles.length > 0
	) {
		module.transformFiles = emittedFiles;
	}
	const astBuffer = ast
		? serializeAst(ast)
		: await parseAsync(code, false, options.jsx !== false, false, true);

	return {
		astBuffer,
		code,
		customTransformCache,
		loadSourcemap: customTransformCache ? undefined : cachedLoadSourcemap,
		originalCode,
		originalSourcemap,
		safeVariableNames: null,
		sourcemapChain,
		transformDependencies
	};
}
