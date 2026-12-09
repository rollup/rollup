const assert = require('node:assert/strict');
const path = require('node:path');
/**
 * @type {import('../../src/rollup/types')} Rollup
 */
// @ts-expect-error not included in types
const rollup = require('../../dist/rollup');
const { compareLogs, runTestSuiteWithSamples } = require('../testHelpers.js');
const { findScopeProblems } = require('../helpers/decodedScopes.js');

const FORMATS = ['amd', 'cjs', 'system', 'es', 'iife', 'umd'];

runTestSuiteWithSamples(
	'sourcemaps',
	path.resolve(__dirname, 'samples'),
	/**
	 * @param {import('../types').TestConfigSourcemap} config
	 */
	(directory, config) => {
		(config.skip ? describe.skip : config.solo ? describe.only : describe)(
			path.basename(directory) + ': ' + config.description,
			() => {
				for (const format of config.formats || FORMATS) {
					it('generates ' + format, async () => {
						process.chdir(directory);
						const warnings = [];
						const inputOptions = {
							input: directory + '/main.js',
							onwarn: warning => warnings.push(warning),
							strictDeprecations: true,
							...config.options
						};
						const outputOptions = {
							exports: 'auto',
							file: directory + '/_actual/bundle.' + format + '.js',
							format,
							sourcemap: true,
							...(config.options || {}).output
						};

						let bundle = await rollup.rollup(inputOptions);
						await generateAndTestBundle(bundle, outputOptions, config, format, warnings);
						// cache rebuild does not reemit warnings.
						if (config.warnings) {
							return;
						}
						// test cache noop rebuild
						bundle = await rollup.rollup({ cache: bundle, ...inputOptions });
						await generateAndTestBundle(bundle, outputOptions, config, format, warnings);
					});
				}
			}
		);
	}
);

async function generateAndTestBundle(bundle, outputOptions, config, format, warnings) {
	if (config.warnings) {
		compareLogs(warnings, config.warnings);
	} else if (warnings.length > 0) {
		throw new Error(`Unexpected warnings`);
	}

	const {
		output: [{ code, map, fileName, sourcemapFileName }]
	} = await bundle.write(outputOptions);
	if (map.scopes) {
		assert.equal(map.scopes.length, map.sources.length);
	}
	assert.deepEqual(findScopeProblems(map, code), []);
	await config.test(code, map, { fileName, sourcemapFileName, format });
}
