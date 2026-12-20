import pkg from '../../package.json' with { type: 'json' };
import type Graph from '../Graph';
import type {
	NormalizedInputOptions,
	Plugin,
	PluginCache,
	PluginContext,
	SerializablePluginCache,
	UniqueModuleId
} from '../rollup/types';
import { BLANK, EMPTY_OBJECT } from './blank';
import { createCodeEditor } from './codeEditor';
import type { FileEmitter } from './FileEmitter';
import { LOGLEVEL_DEBUG, LOGLEVEL_INFO, LOGLEVEL_WARN } from './logging';
import { getLogHandler } from './logHandler';
import { error, logPluginError, warnDeprecation } from './logs';
import { type NormalizedModuleId, normalizeModuleIdToObject } from './moduleId';
import { normalizeLog } from './options/options';
import { createParseAndWalk } from './parseAndWalk';
import { createParse } from './parseAst';
import { createPluginCache, getCacheForUncacheablePlugin, NO_CACHE } from './PluginCache';
import type { ReplaceContext } from './PluginDriver';
import { ANONYMOUS_OUTPUT_PLUGIN_PREFIX, ANONYMOUS_PLUGIN_PREFIX } from './pluginNames';
import { URL_THIS_RESOLVE } from './urls';

const rollupVersion = pkg.version;

const parse = createParse(() => false);
const parseAndWalk = createParseAndWalk(() => false, false);

// A map from a load hook can become the original source of its module, so its
// scopes reach the bundle.
const loadHookParse = createParse(() => true);
const parseAndWalkWithScopesByDefault = createParseAndWalk(() => true, false);

export const replaceLoadContext: ReplaceContext = context => ({
	...context,
	parse: loadHookParse,
	parseAndWalk: parseAndWalkWithScopesByDefault
});

export function getNormalizedImporter(
	importer: UniqueModuleId,
	deprecatedImporterAttributes: Record<string, string> | undefined,
	pluginName: string,
	options: NormalizedInputOptions
): NormalizedModuleId {
	const normalizedImporter = normalizeModuleIdToObject(importer);
	const hasDeprecatedImporterAttributes =
		!!deprecatedImporterAttributes && Object.keys(deprecatedImporterAttributes).length > 0;
	if (
		typeof importer === 'string' &&
		!normalizedImporter.attributes &&
		hasDeprecatedImporterAttributes
	) {
		warnDeprecation(
			'The "importerAttributes" option is deprecated. Provide a UniqueModuleId for "importer" instead.',
			URL_THIS_RESOLVE,
			true,
			options,
			pluginName
		);
		return normalizeModuleIdToObject({
			attributes: deprecatedImporterAttributes,
			rawId: importer
		});
	}
	return normalizedImporter;
}

export function getPluginContext(
	plugin: Plugin,
	pluginCache: Record<string, SerializablePluginCache> | void,
	graph: Graph,
	options: NormalizedInputOptions,
	fileEmitter: FileEmitter,
	existingPluginNames: Set<string>
): PluginContext {
	const { logLevel, onLog } = options;
	let cacheable = true;
	if (typeof plugin.cacheKey !== 'string') {
		if (
			plugin.name.startsWith(ANONYMOUS_PLUGIN_PREFIX) ||
			plugin.name.startsWith(ANONYMOUS_OUTPUT_PLUGIN_PREFIX) ||
			existingPluginNames.has(plugin.name)
		) {
			cacheable = false;
		} else {
			existingPluginNames.add(plugin.name);
		}
	}

	let cacheInstance: PluginCache;
	if (!pluginCache) {
		cacheInstance = NO_CACHE;
	} else if (cacheable) {
		const cacheKey = plugin.cacheKey || plugin.name;
		cacheInstance = createPluginCache(
			pluginCache[cacheKey] || (pluginCache[cacheKey] = Object.create(null))
		);
	} else {
		cacheInstance = getCacheForUncacheablePlugin(plugin.name);
	}

	return {
		addWatchFile(id) {
			graph.watchFiles[id] = true;
		},
		cache: cacheInstance,
		createCodeEditor,
		debug: getLogHandler(LOGLEVEL_DEBUG, 'PLUGIN_LOG', onLog, plugin.name, logLevel),
		emitFile: fileEmitter.emitFile.bind(fileEmitter),
		error(error_): never {
			return error(logPluginError(normalizeLog(error_), plugin.name));
		},
		fs: options.fs,
		getFileName: fileEmitter.getFileName,
		getModuleIds: () => graph.modulesById.keys(),
		getModuleInfo: graph.getModuleInfo,
		getWatchFiles: () => Object.keys(graph.watchFiles),
		info: getLogHandler(LOGLEVEL_INFO, 'PLUGIN_LOG', onLog, plugin.name, logLevel),
		load(resolvedId) {
			return graph.moduleLoader.preloadModule(resolvedId);
		},
		meta: {
			rollupVersion,
			watchMode: graph.watchMode
		},
		parse,
		parseAndWalk,
		resolve(
			source,
			importer,
			{
				attributes,
				custom,
				importerAttributes: deprecatedImporterAttributes,
				isEntry,
				skipSelf
			} = BLANK
		) {
			skipSelf ??= true;
			const {
				id: importerId,
				attributes: importerAttributes,
				rawId: importerRawId
			} = importer
				? getNormalizedImporter(importer, deprecatedImporterAttributes, plugin.name, options)
				: BLANK;
			return graph.moduleLoader.resolveId(
				source,
				importerId,
				custom,
				isEntry,
				attributes || EMPTY_OBJECT,
				importerAttributes || EMPTY_OBJECT,
				importerRawId,
				skipSelf ? [{ importer: importerId, plugin, source }] : null
			);
		},
		setAssetSource: fileEmitter.setAssetSource,
		warn: getLogHandler(LOGLEVEL_WARN, 'PLUGIN_WARNING', onLog, plugin.name, logLevel)
	};
}
