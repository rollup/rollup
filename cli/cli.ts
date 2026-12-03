#!/usr/bin/env node
import help from 'help.md';
import process from 'node:process';
import argParser from 'yargs-parser';
import package_ from '../package.json' with { type: 'json' };
import { commandAliases } from '../src/utils/options/mergeOptions';
import { flushOutput } from './logging';
import run from './run/index';

const booleanFlags = new Set([
	'amd.autoId',
	'amd.forceJsExtensionForImports',
	'bundleConfigAsCjs',
	'compact',
	'extend',
	'failAfterWarnings',
	'forceExit',
	'generatedCode.arrowFunctions',
	'generatedCode.constBindings',
	'generatedCode.objectShorthand',
	'generatedCode.reservedNamesAsProps',
	'generatedCode.symbols',
	'help',
	'inlineDynamicImports',
	'minifyInternalExports',
	'noConflict',
	'perf',
	'preserveModules',
	'preserveSymlinks',
	'shimMissingExports',
	'silent',
	'sourcemapDebugIds',
	'sourcemapExcludeSources',
	'strictDeprecations',
	'treeshake.annotations',
	'treeshake.correctVarValueBeforeDeclaration',
	'treeshake.moduleSideEffects',
	'treeshake.propertyReadSideEffects',
	'treeshake.tryCatchDeoptimization',
	'treeshake.unknownGlobalSideEffects',
	'validate',
	'version',
	'waitForBundleInput',
	'watch',
	'watch.allowInputInsideOutputPath',
	'watch.clearScreen',
	'watch.skipWrite'
]);

function normalizeLongOptionDash(cliArguments: string[]): string[] {
	const normalized: string[] = [];
	for (let index = 0; index < cliArguments.length; index++) {
		const argument = cliArguments[index];
		if (argument === '--') {
			normalized.push(...cliArguments.slice(index));
			break;
		}
		if (
			argument.startsWith('--') &&
			argument.length > 2 &&
			!argument.includes('=') &&
			!argument.startsWith('--no-') &&
			!booleanFlags.has(argument.slice(2)) &&
			cliArguments[index + 1] === '-'
		) {
			// yargs-parser treats a bare "-" after a space-separated long option as a
			// positional argument instead of its value; "--option=-" matches short-option behavior.
			normalized.push(`${argument}=-`);
			index++;
		} else {
			normalized.push(argument);
		}
	}
	return normalized;
}

const command = argParser(normalizeLongOptionDash(process.argv.slice(2)), {
	alias: commandAliases,
	configuration: { 'camel-case-expansion': false }
});

if (command.help || (process.argv.length <= 2 && process.stdin.isTTY)) {
	console.log(`\n${help}\n`);
} else if (command.version) {
	console.log(`rollup v${package_.version}`);
} else {
	const promise = run(command);
	if (command.forceExit) {
		promise.then(async () => {
			await Promise.all([flushOutput(process.stdout), flushOutput(process.stderr)]);
			process.exit();
		});
	}
}
