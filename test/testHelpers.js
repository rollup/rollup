/**
 * @typedef {import('../src/rollup/types').RollupError} RollupError
 * @typedef {import('../src/rollup/types').RollupLog} RollupLog
 * @typedef {import('../src/rollup/types').LogLevel} LogLevel
 * @typedef {import('../src/rollup/types').Plugin} Plugin
 * @typedef {import('./types').TestConfigBase} TestConfigBase
 */

const assert = require('node:assert');
const {
	closeSync,
	fsyncSync,
	openSync,
	readdirSync,
	renameSync,
	unlinkSync,
	rmSync,
	writeFileSync,
	writeSync,
	existsSync
} = require('node:fs');
const path = require('node:path');
const { platform, version } = require('node:process');
const { Parser } = require('acorn');
const { importAssertions } = require('acorn-import-assertions');
const importPhases = require('acorn-import-phases');
const jsx = require('acorn-jsx');
const fixturify = require('fixturify');
const { deserializeAst, deserializeLazyAst, serializeAst } = require('../dist/parseAst');

if (!globalThis.defineTest) {
	globalThis.defineTest = config => config;
}

/**
 * @param {number} ms
 * @returns {Promise<void>}
 */
exports.wait = function wait(ms) {
	return new Promise(fulfil => {
		setTimeout(fulfil, ms);
	});
};

/**
 * @param {Promise<unknown>} promise
 * @param {number} timeoutMs
 * @param {() => unknown} onTimeout
 * @return {Promise<unknown>}
 */
exports.withTimeout = function withTimeout(promise, timeoutMs, onTimeout) {
	let timeoutId;
	return Promise.race([
		promise.then(() => clearTimeout(timeoutId)),
		new Promise((resolve, reject) => {
			timeoutId = setTimeout(() => {
				try {
					onTimeout();
					resolve();
				} catch (error) {
					reject(error);
				}
			}, timeoutMs);
		})
	]);
};

/**
 * @returns {{promise: Promise<void>, resolve: (value?: void) => void}}
 */
exports.createDeferred = function createDeferred() {
	let resolve;
	const promise = new Promise(resolution => {
		resolve = resolution;
	});
	return { promise, resolve };
};

function normaliseError(error, expected) {
	if (!error) {
		throw new Error(`Expected an error but got ${JSON.stringify(error)}`);
	}
	const clone = { ...error, message: error.message };
	delete clone.stack;
	delete clone.toString;
	if (!Object.hasOwn(expected, 'originalMessage')) {
		delete clone.originalMessage;
	}
	if (clone.watchFiles) {
		clone.watchFiles.sort();
	}
	if (clone.frame) {
		clone.frame = clone.frame.replace(/\s+$/gm, '');
	}
	if (clone.cause) {
		clone.cause = normaliseError(clone.cause, expected.cause || {});
	}
	return clone;
}

/**
 * @param {RollupError} actual
 * @param {RollupError} expected
 */
exports.compareError = function compareError(actual, expected) {
	actual = normaliseError(actual, expected);
	if (expected.frame) {
		expected.frame = deindent(expected.frame);
	}
	assert.deepEqual(actual, expected);
	if (actual.stack) {
		assert.ok(actual.stack.includes(expected.message));
	}
};

/**
 * @param {{ (): unknown; }} testFunction
 * @param {RollupError} expectedError
 */
exports.expectError = async function (testFunction, expectedError) {
	let caughtError = null;
	try {
		await testFunction();
	} catch (error) {
		caughtError = error;
	}
	if (!caughtError) {
		throw new Error('Expected an error but none was thrown');
	}
	exports.compareError(caughtError, expectedError);
};

/**
 * @param {(RollupLog & {level: LogLevel})[]} actual
 * @param {(RollupLog & {level: LogLevel})[]} expected
 */
exports.compareLogs = function compareLogs(actual, expected) {
	const sortedExpected = [...expected].sort(sortLogs);
	const normalizedActual = [...actual]
		.sort(sortLogs)
		.map((log, index) => normaliseError(log, sortedExpected[index] || {}));
	try {
		assert.deepEqual(
			normalizedActual,
			sortedExpected.map(warning => {
				if (warning.frame) {
					warning.frame = deindent(warning.frame);
				}
				return warning;
			})
		);
	} catch (error) {
		console.log('Actual logs:', JSON.stringify(normalizedActual));
		throw error;
	}
};

/**
 * @param {RollupLog} a
 * @param {RollupLog} b
 */
function sortLogs(a, b) {
	return a.message === b.message ? 0 : a.message < b.message ? -1 : 1;
}

/**
 * @param {string} stringValue
 */
function deindent(stringValue) {
	return stringValue.slice(1).replace(/^\t+/gm, '').replace(/\s+$/gm, '').trim();
}

exports.deindent = deindent;

exports.getBundleCode = async function getBundleCode(bundle, { format = 'es' } = {}) {
	const {
		output: [module]
	} = await bundle.generate({
		exports: 'auto',
		format
	});
	return module.code;
};

exports.executeBundle = async function executeBundle(bundle, require) {
	const wrapper = new Function(
		'module',
		'exports',
		'require',
		await exports.getBundleCode(bundle, { format: 'cjs' })
	);
	const module = { exports: {} };
	wrapper(module, module.exports, require);
	return module.exports;
};

/**
 * @param {Iterable<[string, any]>} entries
 * @returns {Record<string, any>}
 */
exports.getObject = function getObject(entries) {
	const object = {};
	for (const [key, value] of entries) {
		object[key] = value;
	}
	return object;
};

/**
 * @param {Record<string, string>} modules
 * @returns {Plugin}
 */
exports.loader = function loader(modules) {
	modules = Object.assign(Object.create(null), modules);
	return {
		name: 'test-plugin-loader',
		resolveId(id) {
			return id in modules ? id : null;
		},
		load(id) {
			return modules[id];
		}
	};
};

exports.normaliseOutput = function normaliseOutput(code) {
	return code.toString().trim().replace(/\r\n/g, '\n');
};

exports.getSystemExportRecorder = function getSystemExportRecorder() {
	let execute;
	const exportHistory = [];
	const recordSystemExport = (name, value) => {
		if (typeof name === 'object' && name !== null) {
			for (const key of Object.keys(name)) {
				exportHistory.push([key, name[key]]);
			}
			return name;
		}
		exportHistory.push([name, value]);
		return value;
	};
	const valuesOf = name => exportHistory.filter(([key]) => key === name).map(([, value]) => value);
	return {
		context: {
			System: {
				register(_dependencies, declaration) {
					({ execute } = declaration(recordSystemExport));
				}
			}
		},
		execute() {
			return execute();
		},
		valuesOf,
		definedValues(name) {
			return valuesOf(name).filter(value => value !== undefined);
		},
		last(name) {
			const values = valuesOf(name);
			if (values.length === 0) {
				throw new Error(`No exported values for "${name}"`);
			}
			return values[values.length - 1];
		}
	};
};

/**
 * @template {TestConfigBase} C
 * @param {string} suiteName
 * @param {string} samplesDirectory
 * @param {(directory: string, config: C) => void} runTest
 * @param {() => void | Promise<void>} [onTeardown]
 */
function runTestSuiteWithSamples(suiteName, samplesDirectory, runTest, onTeardown) {
	describe(suiteName, () => runSamples(samplesDirectory, runTest, onTeardown));
}

// You can run only or skip certain kinds of tests by appending .only or .skip
/**
 * @template {TestConfigBase} C
 * @param {string} suiteName
 * @param {string} samplesDirectory
 * @param {(directory: string, config: C) => void} runTest
 * @param {() => void | Promise<void>} onTeardown
 */
runTestSuiteWithSamples.only = function (suiteName, samplesDirectory, runTest, onTeardown) {
	describe.only(suiteName, () => runSamples(samplesDirectory, runTest, onTeardown));
};

/**
 * @param {string} suiteName
 */
runTestSuiteWithSamples.skip = function (suiteName) {
	describe.skip(suiteName, () => {});
};

exports.runTestSuiteWithSamples = runTestSuiteWithSamples;

/**
 * @template {TestConfigBase} C
 * @param {string} samplesDirectory
 * @param {(directory: string, config: C) => void} runTest
 * @param {Mocha.Func} onTeardown
 */
function runSamples(samplesDirectory, runTest, onTeardown) {
	if (onTeardown) {
		afterEach(onTeardown);
	}

	for (const fileName of readdirSync(samplesDirectory)
		.filter(name => name[0] !== '.')
		.sort()) {
		runTestsInDirectory(path.join(samplesDirectory, fileName), runTest);
	}
}

/**
 * @template {TestConfigBase} C
 * @param {string} directory
 * @param {(directory: string, config: C) => void} runTest
 */
function runTestsInDirectory(directory, runTest) {
	const fileNames = getFileNamesAndRemoveOutput(directory);
	if (fileNames.includes('_config.js')) {
		loadConfigAndRunTest(directory, runTest);
	} else if (fileNames.length === 0) {
		console.warn(`Removing empty test directory ${directory}`);
		rmSync(directory, {
			force: true,
			recursive: true
		});
	} else {
		describe(path.basename(directory), () => {
			for (const fileName of fileNames.filter(name => name[0] !== '.').sort()) {
				runTestsInDirectory(path.join(directory, fileName), runTest);
			}
		});
	}
}

/**
 * @param {string} directory
 */
function getFileNamesAndRemoveOutput(directory) {
	try {
		return readdirSync(directory).filter(fileName => {
			if (fileName === '_actual') {
				rmSync(path.join(directory, '_actual'), {
					force: true,
					recursive: true
				});
				return false;
			}
			if (fileName.startsWith('_actual.')) {
				unlinkSync(path.join(directory, fileName));
				return false;
			}
			return true;
		});
	} catch (error) {
		if (error.code === 'ENOTDIR') {
			throw new Error(
				`${directory} is not located next to a "_config.js" file but is not a directory or old test output either. Please inspect and consider removing the file.`,
				{ cause: error }
			);
		}
		throw error;
	}
}

exports.getFileNamesAndRemoveOutput = getFileNamesAndRemoveOutput;

/**
 * Pretends test failures happen in the sample's "_config.js" by temporarily
 * patching the global `it` during test registration. Tools that read stack
 * traces like GitHub Actions annotations or IDE test runners then point at
 * the sample instead of shared harness code.
 *
 * @param {string} configFile
 * @param {() => void} registerTests
 */
function runTestWithConfigAsFailureLocation(configFile, registerTests) {
	const originalIt = globalThis.it;

	/**
	 * @param {string} testName
	 * @param {Mocha.AsyncFunc} testFunction
	 */
	const itReportingConfigLocation = (testName, testFunction) =>
		originalIt(testName, locateFailuresInConfigFile(testFunction, configFile));

	/**
	 * @param {string} testName
	 * @param {Mocha.AsyncFunc} testFunction
	 */
	itReportingConfigLocation.only = (testName, testFunction) =>
		originalIt.only(testName, locateFailuresInConfigFile(testFunction, configFile));

	itReportingConfigLocation.skip = originalIt.skip;
	globalThis.it = /** @type {any} */ (itReportingConfigLocation);
	try {
		registerTests();
	} finally {
		globalThis.it = originalIt;
	}
}

/**
 * Wraps a test function so that the topmost stack frame of a failure points
 * at the sample's "_config.js" file, at the exact location if the failure
 * originates there. Test functions using the "done" callback style cannot be
 * wrapped without confusing Mocha's async detection and are returned
 * unchanged.
 *
 * @param {Mocha.AsyncFunc} testFunction
 * @param {string} configFile
 * @returns {Mocha.AsyncFunc}
 */
function locateFailuresInConfigFile(testFunction, configFile) {
	if (testFunction.length > 0) {
		return testFunction;
	}
	return async function () {
		try {
			return await testFunction.call(this);
		} catch (error) {
			if (error instanceof Error && typeof error.stack === 'string') {
				const stackLines = error.stack.split('\n');
				const firstStackFrameIndex = stackLines.findIndex(stackLine => /^ {4}at /.test(stackLine));
				if (firstStackFrameIndex >= 0) {
					const configFrame = stackLines
						.slice(firstStackFrameIndex)
						.find(stackLine => stackLine.includes(configFile));
					const failureLocation = configFrame
						? configFrame.slice(configFrame.indexOf(configFile)).replace(/\)$/, '')
						: `${configFile}:1:1`;
					stackLines.splice(
						firstStackFrameIndex,
						0,
						`    at Context.<anonymous> (${failureLocation})`
					);
					error.stack = stackLines.join('\n');
				}
			}
			throw error;
		}
	};
}

/**
 * @template {TestConfigBase} C
 * @param {string} directory
 * @param {(directory: string, config: C) => void} runTest
 */
function loadConfigAndRunTest(directory, runTest) {
	const configFile = path.join(directory, '_config.js');
	const config = require(configFile);
	if (!config || !config.description) {
		throw new Error(`Found invalid config without description: ${configFile}`);
	}
	if (
		(!config.skipIfWindows || platform !== 'win32') &&
		(!config.onlyWindows || platform === 'win32') &&
		(!config.minNodeVersion || config.minNodeVersion <= Number(/^v(\d+)/.exec(version)[1]))
	) {
		runTestWithConfigAsFailureLocation(configFile, () => runTest(directory, config));
	}
}

/**
 * @param {string} actualDirectory
 * @param {string} expectedDirectory
 */
exports.assertDirectoriesAreEqual = function assertDirectoriesAreEqual(
	actualDirectory,
	expectedDirectory
) {
	const actualFiles = fixturify.readSync(actualDirectory);

	let expectedFiles;
	try {
		expectedFiles = fixturify.readSync(expectedDirectory);
	} catch {
		expectedFiles = [];
	}
	assertFilesAreEqual(actualFiles, expectedFiles);
};

function assertFilesAreEqual(actualFiles, expectedFiles, directories = []) {
	for (const fileName of Object.keys({ ...actualFiles, ...expectedFiles })) {
		const pathSegments = [...directories, fileName];
		if (typeof actualFiles[fileName] === 'object' && typeof expectedFiles[fileName] === 'object') {
			assertFilesAreEqual(actualFiles[fileName], expectedFiles[fileName], pathSegments);
			continue;
		}

		const shortName = pathSegments.join('/');
		assert.strictEqual(
			`${shortName}: ${actualFiles[fileName]}`,
			`${shortName}: ${expectedFiles[fileName]}`
		);
	}
}

exports.assertFilesAreEqual = assertFilesAreEqual;

/**
 * @param {string} actual
 * @param {string} expected
 */
exports.assertIncludes = function assertIncludes(actual, expected) {
	try {
		assert.ok(
			actual.includes(expected),
			`${JSON.stringify(actual)}\nshould include\n${JSON.stringify(expected)}`
		);
	} catch (error) {
		error.actual = actual;
		error.expected = expected;
		throw error;
	}
};

/**
 * @param {string} actual
 * @param {string} expected
 */
exports.assertDoesNotInclude = function assertDoesNotInclude(actual, expected) {
	try {
		assert.ok(
			!actual.includes(expected),
			`${JSON.stringify(actual)}\nshould not include\n${JSON.stringify(expected)}`
		);
	} catch (error) {
		error.actual = actual;
		error.expected = expected;
		throw error;
	}
};

/**
 * Workaround a race condition in fs.writeFileSync that temporarily creates
 * an empty file for a brief moment which may be read by rollup watch - even
 * if the content being overwritten is identical.
 *
 * @param {string} filePath
 * @param {string} contents
 */
function atomicWriteFileSync(filePath, contents) {
	const stagingPath = filePath + '_';
	writeFileSync(stagingPath, contents);
	renameSync(stagingPath, filePath);
}

exports.atomicWriteFileSync = atomicWriteFileSync;

/**
 * It appears that on macOS, it sometimes takes long for the file system to update
 *
 * @param {string} filePath
 * @param {string} contents
 */
exports.writeAndSync = function writeAndSync(filePath, contents) {
	const file = openSync(filePath, 'w');
	writeSync(file, contents);
	fsyncSync(file);
	closeSync(file);
};

/**
 * Sometimes, watchers on macOS do not seem to fire. In those cases, it helps
 * to write the same content again. This function returns a callback to stop
 * further updates.
 *
 * @param {string} filePath
 * @param {string} contents
 */
exports.writeAndRetry = function writeAndRetry(filePath, contents) {
	let retries = 0;
	let updateRetryTimeout;

	const writeFile = () => {
		if (retries > 0) {
			console.error(`RETRIED writeFile (${retries})`);
		}
		retries++;
		atomicWriteFileSync(filePath, contents);
		updateRetryTimeout = setTimeout(writeFile, 1000);
	};

	writeFile();
	return () => clearTimeout(updateRetryTimeout);
};

/**
 * @param {any} object
 * @param {any} replaced
 */
exports.replaceDirectoryInStringifiedObject = function replaceDirectoryInStringifiedObject(
	object,
	replaced
) {
	return JSON.stringify(object, null, 2).replace(
		new RegExp(
			JSON.stringify(JSON.stringify(replaced).slice(1, -1)).slice(1, -1) + '[/\\\\]*',
			'g'
		),
		'**/'
	);
};

/** @type {boolean} */
exports.hasEsBuild = existsSync(path.join(__dirname, '../dist/es'));

const acornParser = Parser.extend(importAssertions, importPhases(), jsx());

exports.verifyAstPlugin = {
	name: 'verify-ast',
	moduleParsed: ({ ast, code }) => {
		const acornAst = acornParser.parse(code, { ecmaVersion: 'latest', sourceType: 'module' });
		const eagerAst = deserializeAst(serializeAst(ast));
		assert.deepStrictEqual(
			JSON.parse(JSON.stringify(eagerAst, replaceStringifyValues), reviveStringifyValues),
			JSON.parse(JSON.stringify(acornAst, replaceStringifyValues), reviveStringifyValues)
		);
		exports.assertAstEqual(deserializeLazyAst(serializeAst(ast)), eagerAst);
	}
};

function assertAstValueEqual(actual, expected, path) {
	if (Array.isArray(expected)) {
		assert.ok(Array.isArray(actual), `${path} should be an array`);
		assert.strictEqual(actual.length, expected.length, `${path} length`);
		for (let index = 0; index < expected.length; index++) {
			assertAstValueEqual(actual[index], expected[index], `${path}[${index}]`);
		}
		return;
	}
	if (expected instanceof RegExp || actual instanceof RegExp) {
		assert.deepStrictEqual(actual, expected, path);
		return;
	}
	if (expected !== null && typeof expected === 'object') {
		assert.ok(actual !== null && typeof actual === 'object', `${path} should be an object`);
		const enumerableKeys = getEnumerableKeys(actual);
		for (const key of Object.keys(expected)) {
			if (key === 'parent' || expected[key] === undefined) continue;
			assert.ok(enumerableKeys.has(key), `${path}.${key} should be enumerable`);
			assertAstValueEqual(actual[key], expected[key], `${path}.${key}`);
		}
		for (const key of enumerableKeys) {
			if (key === 'parent' || actual[key] === undefined) continue;
			assert.ok(expected[key] !== undefined, `${path} has unexpected property "${key}"`);
		}
		return;
	}
	assert.strictEqual(actual, expected, path);
}

exports.assertAstEqual = (actual, expected) => assertAstValueEqual(actual, expected, 'ast');

function getEnumerableKeys(value) {
	const keys = new Set();
	let current = value;
	while (current && current !== Object.prototype) {
		for (const key of Object.keys(current)) keys.add(key);
		current = Object.getPrototypeOf(current);
	}
	return keys;
}

function toSerializableValue(value) {
	if (Array.isArray(value)) {
		return value.map(toSerializableValue);
	}
	if (value !== null && typeof value === 'object') {
		const result = {};
		for (const key of getEnumerableKeys(value)) {
			if (key === 'parent') continue;
			const childValue = value[key];
			if (childValue !== undefined) {
				result[key] = toSerializableValue(childValue);
			}
		}
		return result;
	}
	return value;
}

exports.serializeModuleInfo = moduleInfo => toSerializableValue(moduleInfo);

exports.getRandomElement = function getRandomElement(array) {
	return array[Math.floor(Math.random() * array.length)];
};

exports.shuffle = function shuffle(array) {
	const shuffled = array.slice();
	for (let shuffledIndex = shuffled.length - 1; shuffledIndex > 0; shuffledIndex--) {
		const replacedIndex = Math.floor(Math.random() * (shuffledIndex + 1));
		[shuffled[shuffledIndex], shuffled[replacedIndex]] = [
			shuffled[replacedIndex],
			shuffled[shuffledIndex]
		];
	}
	return shuffled;
};

const replaceStringifyValues = (key, value) => {
	switch (value?.type) {
		case 'ImportDeclaration':
		case 'ExportNamedDeclaration':
		case 'ExportAllDeclaration': {
			const { attributes, ...nonAttributesProperties } = value;
			return {
				...nonAttributesProperties,
				...(attributes?.length > 0 ? { assertions: attributes } : {})
			};
		}
		case 'ImportExpression': {
			const { options, ...nonOptionsProperties } = value;
			return { ...nonOptionsProperties, ...(options ? { arguments: [options] } : {}) };
		}
		case 'TemplateElement': {
			const {
				value: { cooked, raw },
				...rest
			} = value;
			return cooked != null ? value : { value: { raw }, ...rest };
		}
		case 'ClassDeclaration':
		case 'ClassExpression':
		case 'PropertyDefinition':
		case 'MethodDefinition': {
			const { decorators, ...rest } = value;
			return rest;
		}
		case 'JSXText': {
			// raw text is encoded differently in acorn
			const { raw, ...nonRawProperties } = value;
			return nonRawProperties;
		}
	}

	return key.endsWith('nnotations')
		? undefined
		: typeof value == 'bigint'
			? `~BigInt${value.toString()}`
			: value instanceof RegExp
				? `~RegExp${JSON.stringify({ flags: value.flags, source: value.source })}`
				: value;
};

const reviveStringifyValues = (_, value) =>
	typeof value === 'string'
		? value.startsWith('~BigInt')
			? BigInt(value.slice(7))
			: value.startsWith('~RegExp')
				? new RegExp(JSON.parse(value.slice(7)).source, JSON.parse(value.slice(7)).flags)
				: value
		: value;
