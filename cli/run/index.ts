import type { MergedRollupOptions } from '../../src/rollup/types';
import { logDuplicateImportOptions, logFailAfterWarnings } from '../../src/utils/logs';
import { isWatchEnabled } from '../../src/utils/options/mergeOptions';
import { getAliasName } from '../../src/utils/relativeId';
import { handleError } from '../logging';
import build from './build';
import { getConfigPath } from './getConfigPath';
import { loadConfigFile } from './loadConfigFile';
import type { BatchWarnings } from './loadConfigFileType';
import loadConfigFromCommand from './loadConfigFromCommand';
import { setEnvironment } from './setEnvironment';

export default async function runRollup(command: Record<string, any>): Promise<void> {
	let inputSource;
	if (command._.length > 0) {
		if (command.input) {
			handleError(logDuplicateImportOptions());
		}
		inputSource = command._;
	} else if (typeof command.input === 'string') {
		inputSource = [command.input];
	} else {
		inputSource = command.input;
	}

	if (inputSource && inputSource.length > 0) {
		if (inputSource.some((input: string) => input.includes('='))) {
			command.input = {};
			const keys = getInputKeys(inputSource);
			for (const [index, input] of inputSource.entries()) {
				command.input[keys[index]] = input.slice(Math.max(0, input.indexOf('=') + 1));
			}
		} else {
			command.input = inputSource;
		}
	}

	setEnvironment(command.environment);

	const logFileEvents = extractWatchLogFileEvents(command);
	if (isWatchEnabled(command.watch)) {
		const { watch } = await import('./watch-cli');
		await watch(command, logFileEvents);
	} else {
		try {
			const { options, warnings } = await getConfigs(command);
			try {
				for (const inputOptions of options) {
					if (!inputOptions.cache) {
						// We explicitly disable the cache when unused as the CLI will not
						// use the cache object on the bundle when not in watch mode. This
						// improves performance as the cache is not generated.
						inputOptions.cache = false;
					}
					await build(inputOptions, warnings, command.silent);
				}
				if (command.failAfterWarnings && warnings.warningOccurred) {
					warnings.flush();
					handleError(logFailAfterWarnings());
				}
			} catch (error: any) {
				warnings.flush();
				handleError(error);
			}
		} catch (error: any) {
			handleError(error);
		}
	}
}

// Explicit names are kept. Unnamed inputs then claim the alias of their file
// name in input order, and only inputs that lose that claim get a numeric
// suffix, so a generated suffix never takes the name of another input's file.
function getInputKeys(inputSource: string[]): string[] {
	const valuesByUsedName = new Map<string, string>();
	const keys: string[] = [];
	for (const input of inputSource) {
		const equalsIndex = input.indexOf('=');
		if (equalsIndex > 0) {
			valuesByUsedName.set(input.slice(0, equalsIndex), input.slice(equalsIndex + 1));
		}
	}
	const collidingInputs: number[] = [];
	for (const [index, input] of inputSource.entries()) {
		const equalsIndex = input.indexOf('=');
		if (equalsIndex > 0) {
			keys[index] = input.slice(0, equalsIndex);
			continue;
		}
		const value = input.slice(Math.max(0, equalsIndex + 1));
		const aliasName = getAliasName(input);
		if (!valuesByUsedName.has(aliasName) || valuesByUsedName.get(aliasName) === value) {
			valuesByUsedName.set(aliasName, value);
			keys[index] = aliasName;
		} else {
			collidingInputs.push(index);
		}
	}
	for (const index of collidingInputs) {
		const input = inputSource[index];
		const value = input.slice(Math.max(0, input.indexOf('=') + 1));
		const aliasName = getAliasName(input);
		let uniqueName = aliasName;
		for (
			let suffix = 2;
			valuesByUsedName.has(uniqueName) && valuesByUsedName.get(uniqueName) !== value;
			suffix++
		) {
			uniqueName = aliasName + suffix;
		}
		valuesByUsedName.set(uniqueName, value);
		keys[index] = uniqueName;
	}
	return keys;
}

function extractWatchLogFileEvents(command: Record<string, any>): boolean {
	let logFileEvents = false;
	const watch = command.watch;
	if (watch !== undefined) {
		command.watch = Array.isArray(watch) ? watch.map(extractOption) : extractOption(watch);
	}
	return logFileEvents;

	function extractOption(option: unknown): unknown {
		if (option && typeof option === 'object' && 'logFileEvents' in option) {
			const { logFileEvents: enabled, ...watchOptions } = option;
			logFileEvents = enabled === true;
			return watchOptions;
		}
		return option;
	}
}

async function getConfigs(
	command: any
): Promise<{ options: MergedRollupOptions[]; warnings: BatchWarnings }> {
	if (command.config) {
		const configFile = await getConfigPath(command.config);
		const { options, warnings } = await loadConfigFile(configFile, command, false);
		return { options, warnings };
	}
	return await loadConfigFromCommand(command, false);
}
