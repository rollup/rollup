const assert = require('node:assert');
const {
	existsSync,
	readdirSync,
	readFileSync,
	rmSync,
	unlinkSync,
	writeFileSync
} = require('node:fs');
const { rm, unlink, writeFile, mkdir } = require('node:fs/promises');
const path = require('node:path');
const { hrtime } = require('node:process');
const { copy } = require('fs-extra');
/**
 * @type {import("../../src/rollup/types")} Rollup
 */
const rollup = require('../../dist/rollup');
const {
	atomicWriteFileSync,
	createDeferred,
	executeBundle,
	wait,
	withTimeout
} = require('../testHelpers');

const SAMPLES_DIR = path.join(__dirname, 'samples');
const TEMP_DIR = path.join(__dirname, '../_tmp');
const INPUT_DIR = path.join(TEMP_DIR, 'input');
const ENTRY_FILE = path.join(INPUT_DIR, 'main.js');
const OUTPUT_DIR = path.join(TEMP_DIR, 'output');
const BUNDLE_FILE = path.join(OUTPUT_DIR, 'bundle.js');
const ADDITIONAL_WATCH_FILES = [
	path.join(INPUT_DIR, 'watched-1.js'),
	path.join(INPUT_DIR, 'watched-2.js')
];

describe('rollup.watch', function () {
	this.timeout(40_000);
	let watcher;

	beforeEach(async () => {
		process.chdir(__dirname);
		await rm(TEMP_DIR, {
			force: true,
			recursive: true
		});
		await mkdir(INPUT_DIR, { recursive: true });
		process.chdir(INPUT_DIR);
	});

	afterEach(async () => {
		if (watcher) {
			watcher.close();
			watcher = null;
		}
	});

	it('watches a file and triggers reruns if necessary', async () => {
		let triggerRestart = false;

		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			plugins: {
				name: 'test-plugin',
				options() {
					assert.strictEqual(this.meta.watchMode, true, 'watchMode in options');
				},
				async transform(code) {
					assert.strictEqual(this.meta.watchMode, true, 'watchMode in transform');
					if (triggerRestart) {
						triggerRestart = false;
						await wait(100);
						atomicWriteFileSync(ENTRY_FILE, 'export default 44;');
						await wait(100);
						return code;
					}
				}
			},
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			}
		});
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 42);
				triggerRestart = true;
				atomicWriteFileSync(ENTRY_FILE, 'export default 43;');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 44);
			}
		]);
	});

	it('waits for event listeners', async () => {
		let run = 0;
		const events = new Set();

		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			plugins: {
				async writeBundle() {
					if (run++ === 0) {
						await wait(100);
						atomicWriteFileSync(ENTRY_FILE, 'export default 48;');
						await wait(100);
					}
					if (run === 2) {
						watcher.close();
					}
				}
			},
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			}
		});
		await new Promise((resolve, reject) => {
			let currentEvent = null;
			const handleEvent = async (...parameters) => {
				events.add(parameters[0]?.code);
				if (currentEvent) {
					watcher.close();
					return reject(
						new Error(
							`Event ${JSON.stringify(parameters)} was emitted while handling ${JSON.stringify(
								currentEvent
							)}.`
						)
					);
				}
				currentEvent = parameters;
				await wait(100);
				currentEvent = null;
			};
			// This should work but should not have an effect
			watcher.off('event', handleEvent);
			watcher.on('event', handleEvent);
			watcher.on('change', handleEvent);
			watcher.on('restart', handleEvent);
			watcher.on('close', resolve);
		});
		assert.deepStrictEqual([...events], ['START', 'BUNDLE_START', 'BUNDLE_END', 'END', undefined]);
	});

	it('emits an error event if a listener throws while re-running', async () => {
		let bundleStarts = 0;
		const codes = [];
		let reportedError = null;

		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			}
		});
		await withTimeout(
			new Promise(resolve => {
				watcher.on('event', async event => {
					codes.push(event.code);
					if (event.code === 'BUNDLE_START' && ++bundleStarts === 2) {
						throw new Error('listener failed');
					}
					if (event.code === 'BUNDLE_END') {
						await event.result.close();
						if (bundleStarts === 1) {
							await wait(100);
							atomicWriteFileSync(ENTRY_FILE, 'export default 44;');
						}
					}
					if (event.code === 'ERROR') {
						reportedError = event.error;
					}
					if (event.code === 'END' && reportedError) {
						resolve();
					}
				});
			}),
			10_000,
			() => {
				throw new Error('timed out waiting for ERROR followed by END');
			}
		);
		assert.strictEqual(reportedError.message, 'listener failed');
		assert.deepStrictEqual(codes.slice(-2), ['ERROR', 'END']);
	});

	it('emits an error event if a listener throws during the initial run', async () => {
		const codes = [];
		let reportedError = null;

		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			}
		});
		await withTimeout(
			new Promise(resolve => {
				watcher.on('event', event => {
					codes.push(event.code);
					if (event.code === 'BUNDLE_START') {
						throw new Error('listener failed');
					}
					if (event.code === 'ERROR') {
						reportedError = event.error;
					}
					if (event.code === 'END' && reportedError) {
						resolve();
					}
				});
			}),
			10_000,
			() => {
				throw new Error('timed out waiting for ERROR followed by END');
			}
		);
		assert.strictEqual(reportedError.message, 'listener failed');
		assert.deepStrictEqual(codes, ['START', 'BUNDLE_START', 'ERROR', 'END']);
	});

	it('keeps rebuilding after a listener threw during a re-run', async () => {
		let bundleStarts = 0;
		let reportedError = null;

		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			}
		});
		await withTimeout(
			new Promise(resolve => {
				watcher.on('event', async event => {
					if (event.code === 'BUNDLE_START' && ++bundleStarts === 2) {
						throw new Error('listener failed');
					}
					if (event.code === 'BUNDLE_END') {
						await event.result.close();
						if (bundleStarts === 1) {
							await wait(100);
							atomicWriteFileSync(ENTRY_FILE, 'export default 44;');
						}
						if (reportedError && run(BUNDLE_FILE) === 45) {
							resolve();
						}
					}
					if (event.code === 'ERROR') {
						if (!reportedError) {
							reportedError = event.error;
						}
						await wait(300);
						atomicWriteFileSync(ENTRY_FILE, 'export default 45;');
					}
				});
			}),
			10_000,
			() => {
				throw new Error('the watcher did not rebuild');
			}
		);
		assert.strictEqual(reportedError.message, 'listener failed');
	});

	it('keeps calling the closeWatcher hook after a run failed with a pending rerun', async () => {
		let bundleStarts = 0;
		let closeWatcherRuns = 0;
		let failOnEnd = false;
		let reportedError = null;
		let invalidatedDuringSecondRun = false;

		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			plugins: {
				name: 'test-plugin',
				async transform(code) {
					if (bundleStarts === 2) {
						await wait(300);
						atomicWriteFileSync(ENTRY_FILE, 'export default 45;');
						const invalidationDeadline = Date.now() + 5000;
						while (!invalidatedDuringSecondRun && Date.now() < invalidationDeadline) {
							await wait(50);
						}
						assert.ok(invalidatedDuringSecondRun);
					}
					return code;
				},
				closeWatcher() {
					closeWatcherRuns++;
				}
			},
			watch: {
				onInvalidate(id) {
					if (id === ENTRY_FILE && bundleStarts === 2) {
						invalidatedDuringSecondRun = true;
					}
				}
			},
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			}
		});
		await withTimeout(
			new Promise(resolve => {
				watcher.on('event', async event => {
					if (event.code === 'BUNDLE_START' && ++bundleStarts === 2) {
						failOnEnd = true;
					}
					if (event.code === 'BUNDLE_END') {
						await event.result.close();
						if (bundleStarts === 1) {
							await wait(100);
							atomicWriteFileSync(ENTRY_FILE, 'export default 44;');
						}
						if (reportedError && run(BUNDLE_FILE) === 46) {
							resolve();
						}
					}
					if (event.code === 'END' && failOnEnd) {
						failOnEnd = false;
						throw new Error('listener failed');
					}
					if (event.code === 'ERROR') {
						if (!reportedError) {
							reportedError = event.error;
						}
						await wait(300);
						atomicWriteFileSync(ENTRY_FILE, 'export default 46;');
					}
				});
			}),
			10_000,
			() => {
				throw new Error('the watcher did not rebuild');
			}
		);
		await wait(300);
		await watcher.close();
		assert.strictEqual(reportedError.message, 'listener failed');
		assert.strictEqual(closeWatcherRuns, 1);
	});

	it('does not fail for virtual files', async () => {
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			plugins: {
				resolveId(id) {
					if (id === 'virtual') {
						return id;
					}
				},
				load(id) {
					if (id === 'virtual') {
						return `export const value = 42;`;
					}
				}
			},
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			}
		});
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 42);
				atomicWriteFileSync(
					ENTRY_FILE,
					"import {value} from 'virtual';\nexport default value + 1;"
				);
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 43);
			}
		]);
	});

	it('passes file events to the watchChange plugin hook once for each change', async () => {
		const watchedFiles = [ENTRY_FILE, ...ADDITIONAL_WATCH_FILES];
		const watchChangeTracker = createWatchChangeTracker(watchedFiles);
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		await createAdditionalWatchFiles();
		await wait(100);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			plugins: watchChangeTracker.plugin
		});
		watchChangeTracker.track(watcher);
		await withTimeout(waitForWatcherEvent(watcher, 'END'), 10_000, () => {
			throw new Error('The initial build did not finish.');
		});
		assert.strictEqual(run(BUNDLE_FILE), 42);
		for (const watchedFile of watchedFiles) {
			// Give the file watcher time to register and settle.
			await wait(300);
			const rebuildFinished = waitForRebuildAfterChange(watcher, watchedFile);
			atomicWriteFileSync(watchedFile, 'export default 43;');
			await withTimeout(rebuildFinished, 10_000, () => {
				throw new Error(`The rebuild for ${path.basename(watchedFile)} did not finish.`);
			});
			assert.strictEqual(run(BUNDLE_FILE), 43);
			watchChangeTracker.assertWatchChangeCalledPerChangeEvent();
		}
	});

	it('passes change parameter to the watchChange plugin hook', async () => {
		const WATCHED_ID = path.join(INPUT_DIR, 'watched');
		const events = [];
		let ids;
		const expectedIds = [WATCHED_ID, ENTRY_FILE];
		await copy(path.join(SAMPLES_DIR, 'watch-files'), INPUT_DIR);
		await unlink(WATCHED_ID);
		await wait(100);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			watch: {
				buildDelay: 300
			},
			plugins: {
				buildStart() {
					this.addWatchFile(WATCHED_ID);
				},
				watchChange(id, { event }) {
					assert.strictEqual(id, WATCHED_ID);
					events.push(event);
				},
				buildEnd() {
					ids = this.getWatchFiles();
				}
			}
		});

		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 42);
				assert.deepStrictEqual(events, []);
				assert.deepStrictEqual(ids, expectedIds);
				atomicWriteFileSync(WATCHED_ID, 'first');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 42);
				assert.deepStrictEqual(events, ['create']);
				assert.deepStrictEqual(ids, expectedIds);
				atomicWriteFileSync(WATCHED_ID, 'first');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 42);
				assert.deepStrictEqual(events, ['create', 'update']);
				assert.deepStrictEqual(ids, expectedIds);
				unlinkSync(WATCHED_ID);
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 42);
				assert.deepStrictEqual(events, ['create', 'update', 'delete']);
				assert.deepStrictEqual(ids, expectedIds);
			}
		]);
	});

	it('correctly rewrites change event during build delay', async () => {
		const WATCHED_ID = path.join(INPUT_DIR, 'watched');
		const MAIN_ID = ENTRY_FILE;
		let lastEvent = null;
		await copy(path.join(SAMPLES_DIR, 'watch-files'), INPUT_DIR);
		await wait(100);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			watch: {
				buildDelay: 600,
				chokidar: {
					atomic: false
				}
			},
			plugins: {
				buildStart() {
					this.addWatchFile(WATCHED_ID);
				},
				watchChange(id, { event }) {
					if (id === WATCHED_ID) {
						assert.strictEqual(lastEvent, null);
						lastEvent = event;
					}
				}
			}
		});

		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			async () => {
				assert.strictEqual(lastEvent, null);
				atomicWriteFileSync(WATCHED_ID, 'another');
				await wait(100);
				await unlink(WATCHED_ID);
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			async () => {
				assert.strictEqual(lastEvent, 'delete');
				lastEvent = null;
				atomicWriteFileSync(WATCHED_ID, '123');
				await wait(100);
				await unlink(WATCHED_ID);
				// To ensure there is always another change to trigger a rebuild
				atomicWriteFileSync(MAIN_ID, 'export default 43;');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			async () => {
				assert.strictEqual(lastEvent, null);
				atomicWriteFileSync(WATCHED_ID, '123');
				await wait(100);
				atomicWriteFileSync(WATCHED_ID, 'asd');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(lastEvent, 'create');
			}
		]);
	});

	it('calls closeWatcher plugin hook', async () => {
		let calls = 0;
		let context1;
		let context2;
		let closeWatcherContext1;
		let closeWatcherContext2;
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			plugins: [
				{
					buildStart() {
						// eslint-disable-next-line @typescript-eslint/no-this-alias
						context1 = this;
					},
					closeWatcher() {
						// eslint-disable-next-line @typescript-eslint/no-this-alias
						closeWatcherContext1 = this;
						calls++;
					}
				},
				{
					buildStart() {
						// eslint-disable-next-line @typescript-eslint/no-this-alias
						context2 = this;
					},
					closeWatcher() {
						// eslint-disable-next-line @typescript-eslint/no-this-alias
						closeWatcherContext2 = this;
						calls++;
					}
				}
			]
		});
		await sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 42);
				assert.ok(context1);
				assert.ok(context2);
			}
		]);
		await watcher.close();
		assert.strictEqual(calls, 2);
		assert.strictEqual(closeWatcherContext1, context1);
		assert.strictEqual(closeWatcherContext2, context2);
	});

	it('watches a file in code-splitting mode', async () => {
		await copy(path.join(SAMPLES_DIR, 'code-splitting'), INPUT_DIR);
		watcher = rollup.watch({
			input: [path.join(INPUT_DIR, 'main1.js'), path.join(INPUT_DIR, 'main2.js')],
			output: {
				dir: OUTPUT_DIR,
				format: 'cjs',
				exports: 'auto'
			}
		});
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(path.join(OUTPUT_DIR, 'main1.js')), 21);
				assert.strictEqual(run(path.join(OUTPUT_DIR, 'main2.js')), 42);
				atomicWriteFileSync(path.join(INPUT_DIR, 'shared.js'), 'export const value = 22;');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(path.join(OUTPUT_DIR, 'main1.js')), 22);
				assert.strictEqual(run(path.join(OUTPUT_DIR, 'main2.js')), 44);
			}
		]);
	});

	it('watches a file in code-splitting mode cover the last slash of path', async () => {
		await copy(path.join(SAMPLES_DIR, 'code-splitting'), INPUT_DIR);
		watcher = rollup.watch({
			input: [path.join(INPUT_DIR, 'main1.js'), path.join(INPUT_DIR, 'main2.js')],
			output: {
				dir: OUTPUT_DIR + '/',
				format: 'cjs',
				exports: 'auto'
			}
		});
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(path.join(OUTPUT_DIR, 'main1.js')), 21);
				assert.strictEqual(run(path.join(OUTPUT_DIR, 'main2.js')), 42);
				atomicWriteFileSync(path.join(INPUT_DIR, 'shared.js'), 'export const value = 22;');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(path.join(OUTPUT_DIR, 'main1.js')), 22);
				assert.strictEqual(run(path.join(OUTPUT_DIR, 'main2.js')), 44);
			}
		]);
	});

	it('watches a file in code-splitting mode with an input object', async () => {
		await copy(path.join(SAMPLES_DIR, 'code-splitting'), INPUT_DIR);
		watcher = rollup.watch({
			input: {
				_main_1: path.join(INPUT_DIR, 'main1.js'),
				'subfolder/_main_2': path.join(INPUT_DIR, 'main2.js')
			},
			output: {
				dir: OUTPUT_DIR,
				format: 'cjs',
				exports: 'auto'
			}
		});
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(path.join(OUTPUT_DIR, '_main_1.js')), 21);
				assert.strictEqual(run(path.join(OUTPUT_DIR, 'subfolder/_main_2.js')), 42);
				atomicWriteFileSync(path.join(INPUT_DIR, 'shared.js'), 'export const value = 22;');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(path.join(OUTPUT_DIR, '_main_1.js')), 22);
				assert.strictEqual(run(path.join(OUTPUT_DIR, 'subfolder/_main_2.js')), 44);
			}
		]);
	});

	it('recovers from an error', async () => {
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			}
		});
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 42);
				atomicWriteFileSync(ENTRY_FILE, 'export nope;');
			},
			'START',
			'BUNDLE_START',
			"ERROR:main.js (1:7): Expected '{', got 'ident'",
			'END',
			() => {
				atomicWriteFileSync(ENTRY_FILE, 'export default 43;');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 43);
			}
		]);
	});

	it('recovers from an error on initial build', async () => {
		await copy(path.join(SAMPLES_DIR, 'error'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			}
		});
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'ERROR:main.js (2:0): Expression expected',
			'END',
			() => {
				assert.strictEqual(existsSync(BUNDLE_FILE), false);
				atomicWriteFileSync(ENTRY_FILE, '' + 'export default 43;');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 43);
			}
		]);
	});

	it('recovers from a plugin error on initial build', async () => {
		let error = true;
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			plugins: {
				transform() {
					if (error) {
						this.error('This run failed, try again.');
					}
				}
			},
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			}
		});
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'ERROR:[plugin at position 1] main.js: This run failed, try again.',
			'END',
			() => {
				error = false;
				assert.strictEqual(existsSync(BUNDLE_FILE), false);
				atomicWriteFileSync(ENTRY_FILE, 'export default 43;');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 43);
			}
		]);
	});

	it('recovers when a file added in a failing buildEnd hook changes', async () => {
		const watchedFile = path.join(INPUT_DIR, 'watched');
		await copy(path.join(SAMPLES_DIR, 'watch-files'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			plugins: {
				name: 'validate',
				buildEnd() {
					this.addWatchFile(watchedFile);
					if (readFileSync(watchedFile, 'utf8') !== 'valid') this.error('Invalid configuration');
				}
			},
			output: { file: BUNDLE_FILE, format: 'cjs', exports: 'auto' }
		});
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'ERROR:[plugin validate] Invalid configuration',
			'END',
			() => atomicWriteFileSync(watchedFile, 'valid'),
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => assert.strictEqual(run(BUNDLE_FILE), 42)
		]);
	});

	it('awaits and recovers from a plugin error in the watchChange hook', async () => {
		let fail = true;
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			plugins: {
				async watchChange() {
					await wait(300);
					if (fail) {
						this.error('Failed in watchChange');
					}
				}
			},
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			}
		});
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 42);
				atomicWriteFileSync(ENTRY_FILE, 'export default 21;');
			},
			'ERROR:[plugin at position 1] Failed in watchChange',
			'END',
			() => {
				fail = false;
				atomicWriteFileSync(ENTRY_FILE, 'export default 43;');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 43);
			}
		]);
	});

	it('does not start overlapping runs when a change happens while a watchChange hook is running', async () => {
		const WATCHED_ID = path.join(INPUT_DIR, 'watched');
		const watchChangeIds = [];
		let hasTriggeredSecondChange = false;
		const { promise: watchedInvalidation, resolve: resolveWatchedInvalidation } = createDeferred();
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		await writeFile(WATCHED_ID, 'initial');
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			plugins: {
				buildStart() {
					this.addWatchFile(WATCHED_ID);
				},
				async watchChange(id, { event }) {
					// Ignore the initial scan event for the added watch file.
					if (event === 'create') return;
					watchChangeIds.push(id);
					if (id !== ENTRY_FILE || hasTriggeredSecondChange) return;
					hasTriggeredSecondChange = true;
					// A second watched file changes while this hook is still running.
					// Without coalescing, this starts a second run cycle that overlaps
					// with the run triggered by the first change.
					atomicWriteFileSync(WATCHED_ID, 'updated');
					// Keep the change event pending until the second change was
					// observed so that it is guaranteed to arrive in this window.
					await withTimeout(watchedInvalidation, 5000, () => {
						throw new Error('the change of the watched file was not detected');
					});
				},
				async transform() {
					await wait(500);
				}
			},
			watch: {
				onInvalidate(id) {
					// The initial scan of the added watch file must not resolve the
					// handshake before the second change was triggered.
					if (id === WATCHED_ID && hasTriggeredSecondChange) {
						resolveWatchedInvalidation();
					}
				}
			}
		});
		const eventCodes = [];
		watcher.on('event', event => eventCodes.push(event.code));
		await sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				atomicWriteFileSync(ENTRY_FILE, 'export default 21;');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 21);
				// Duplicate change events can occur, e.g. for atomic writes, but
				// both files must be announced and no runs may overlap.
				assert.deepStrictEqual([...new Set(watchChangeIds)], [ENTRY_FILE, WATCHED_ID]);
				assertRunsDoNotOverlapAndAreNotEmpty(eventCodes);
			}
		]);
	});

	it('announces follow-up changes of the same file that arrive while the previous change is still announced', async () => {
		const DEP_ID = path.join(INPUT_DIR, 'dep');
		const receivedChangeEvents = [];
		let hasDeletedDependency = false;
		let dependencyInvalidationCount = 0;
		let dependencyInvalidationCountAtDeletion;
		let hasObservedFollowUpChange = false;
		let hasObservedFollowUpChangeWhenRebuildStarted;
		let announcedEventsWhenRebuildStarted;
		const { promise: dependencyInvalidation, resolve: resolveDependencyInvalidation } =
			createDeferred();
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		await writeFile(DEP_ID, 'initial');
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			plugins: {
				buildStart() {
					this.addWatchFile(DEP_ID);
				},
				async watchChange(id, { event }) {
					// Ignore the initial scan event for the added watch file:
					// changes delivered while the update announcement is held
					// count as follow-up changes.
					if (event === 'create' && !hasDeletedDependency) return;
					receivedChangeEvents.push({ event, id });
					if (id !== DEP_ID || event !== 'update' || hasDeletedDependency) return;
					hasDeletedDependency = true;
					// Give the file watcher time to re-arm the file it just announced
					// and to deliver remaining events for the update: immediate
					// follow-up changes can be missed by the watcher backend.
					await wait(300);
					dependencyInvalidationCountAtDeletion = dependencyInvalidationCount;
					// The follow-up change: deleting the file while its update is
					// still being announced must not be swallowed with the batch
					// it follows.
					unlinkSync(DEP_ID);
					await withTimeout(dependencyInvalidation, 5000, () => {
						throw new Error('the deletion of the watched file was not detected');
					});
					hasObservedFollowUpChange = true;
				}
			},
			watch: {
				onInvalidate(id) {
					if (id !== DEP_ID) return;
					dependencyInvalidationCount++;
					if (
						dependencyInvalidationCountAtDeletion !== undefined &&
						dependencyInvalidationCount > dependencyInvalidationCountAtDeletion
					) {
						resolveDependencyInvalidation();
					}
				}
			}
		});
		watcher.on('event', watcherEvent => {
			if (
				watcherEvent.code !== 'BUNDLE_START' ||
				announcedEventsWhenRebuildStarted ||
				!receivedChangeEvents.some(({ id, event }) => id === DEP_ID && event === 'update')
			) {
				return;
			}
			announcedEventsWhenRebuildStarted = receivedChangeEvents
				.filter(({ id }) => id === DEP_ID)
				.map(({ event }) => event);
			hasObservedFollowUpChangeWhenRebuildStarted = hasObservedFollowUpChange;
		});
		await sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				// A non-atomic write avoids duplicate change events from the
				// rename of an atomic write.
				writeFileSync(DEP_ID, 'updated');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 42);
				assert.ok(
					announcedEventsWhenRebuildStarted,
					'no rebuild was started after the update was announced'
				);
				assert.ok(
					announcedEventsWhenRebuildStarted.length > 1,
					`the follow-up change was not announced before the rebuild started: ${announcedEventsWhenRebuildStarted}`
				);
				assert.ok(
					hasObservedFollowUpChangeWhenRebuildStarted,
					'the rebuild started while the previous change was still being announced'
				);
			}
		]);
	});

	it('absorbs changes that arrive while the restart event is emitted without starting an empty run', async () => {
		const WATCHED_ID = path.join(INPUT_DIR, 'watched');
		const watchChangeIds = [];
		const eventCodes = [];
		let closeWatcherRuns = 0;
		let isEntryFileChangeTriggered = false;
		let hasTriggeredRestartChange = false;
		let watchChangeIdsWhenRebuildStarted;
		const { promise: watchedInvalidation, resolve: resolveWatchedInvalidation } = createDeferred();
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		await writeFile(WATCHED_ID, 'initial');
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			plugins: {
				buildStart() {
					this.addWatchFile(WATCHED_ID);
				},
				watchChange(id, { event }) {
					// Ignore the initial scan event for the added watch file.
					if (event !== 'create') {
						watchChangeIds.push(id);
					}
				},
				closeWatcher() {
					closeWatcherRuns++;
				}
			},
			watch: {
				onInvalidate(id) {
					// The initial scan of the added watch file must not resolve the
					// handshake before the restart change was triggered.
					if (id === WATCHED_ID && hasTriggeredRestartChange) {
						resolveWatchedInvalidation();
					}
				}
			}
		});
		watcher.on('restart', async () => {
			// Ignore the restart triggered by the initial scan of the added watch
			// file and only observe the restart for the entry file change.
			if (!isEntryFileChangeTriggered || hasTriggeredRestartChange) return;
			hasTriggeredRestartChange = true;
			atomicWriteFileSync(WATCHED_ID, 'updated');
			// Hold the restart event until the change was observed so that it is
			// guaranteed to arrive in this window.
			await withTimeout(watchedInvalidation, 5000, () => {
				throw new Error('the change of the watched file was not detected');
			});
		});
		watcher.on('event', watcherEvent => {
			eventCodes.push(watcherEvent.code);
			if (
				watcherEvent.code !== 'BUNDLE_START' ||
				watchChangeIdsWhenRebuildStarted ||
				!isEntryFileChangeTriggered
			) {
				return;
			}
			watchChangeIdsWhenRebuildStarted = [...watchChangeIds];
		});
		await sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				isEntryFileChangeTriggered = true;
				atomicWriteFileSync(ENTRY_FILE, 'export default 21;');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 21);
			}
		]);
		assert.ok(
			watchChangeIdsWhenRebuildStarted,
			'no rebuild was started after the entry file change'
		);
		assert.ok(
			watchChangeIdsWhenRebuildStarted.includes(WATCHED_ID),
			`the restart change was not announced before the rebuild started: ${watchChangeIdsWhenRebuildStarted}`
		);
		assertRunsDoNotOverlapAndAreNotEmpty(eventCodes);
		assert.strictEqual(closeWatcherRuns, 1);
	});

	it('keeps the plugin event listeners when a rerun has nothing left to rebuild', async () => {
		const watchChangeIds = [];
		const eventCodes = [];
		let closeWatcherRuns = 0;
		let isEntryFileChangeTriggered = false;
		let hasWrittenDuringRebuildStart = false;
		let watchChangeCountWhenConsumingBuildEnded;
		const { promise: rebuildInvalidation, resolve: resolveRebuildInvalidation } = createDeferred();
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			plugins: {
				watchChange(id) {
					watchChangeIds.push(id);
				},
				closeWatcher() {
					closeWatcherRuns++;
				}
			},
			watch: {
				onInvalidate(id) {
					if (id === ENTRY_FILE && hasWrittenDuringRebuildStart) {
						resolveRebuildInvalidation();
					}
				}
			}
		});
		watcher.on('event', async watcherEvent => {
			eventCodes.push(watcherEvent.code);
			if (
				watcherEvent.code === 'BUNDLE_END' &&
				hasWrittenDuringRebuildStart &&
				watchChangeCountWhenConsumingBuildEnded === undefined
			) {
				watchChangeCountWhenConsumingBuildEnded = watchChangeIds.length;
				return;
			}
			if (
				watcherEvent.code !== 'START' ||
				!isEntryFileChangeTriggered ||
				hasWrittenDuringRebuildStart
			) {
				return;
			}
			// Give the file watcher time to re-arm the changed file so that it
			// observes this change: immediate follow-up changes can be missed by
			// the watcher backend.
			await wait(300);
			hasWrittenDuringRebuildStart = true;
			// This change arrives after the run started but before it reads the
			// files, so the current build consumes it. Non-atomic writes avoid
			// duplicate change events from the rename of an atomic write.
			writeFileSync(ENTRY_FILE, 'export default 22;');
			// Hold the START event until the change was observed so that it is
			// guaranteed to arrive in this window.
			await withTimeout(rebuildInvalidation, 5000, () => {
				throw new Error('the change of the entry file was not detected');
			});
		});
		await sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				isEntryFileChangeTriggered = true;
				writeFileSync(ENTRY_FILE, 'export default 21;');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 22);
				assert.ok(
					watchChangeCountWhenConsumingBuildEnded !== undefined,
					'the build that consumed the change did not complete'
				);
				assert.ok(
					watchChangeIds.length > watchChangeCountWhenConsumingBuildEnded,
					`the change was not announced after the build that consumed it: ${watchChangeIds}`
				);
			}
		]);
		// Additional full runs can legitimately be triggered by duplicate change
		// events, but no run may be empty: an empty run removes the plugin
		// event listeners without a replacement.
		assertRunsDoNotOverlapAndAreNotEmpty(eventCodes);
		assert.strictEqual(closeWatcherRuns, 1);
	});

	it('announces a change that arrived during a failed run when the next run is triggered', async () => {
		const WATCHED_ID = path.join(INPUT_DIR, 'watched');
		const announcedIds = [];
		let hasTriggeredFailingRebuild = false;
		let hasWrittenWatchedFile = false;
		let isInitialRunCompleted = false;
		let announcedIdCountWhenErrorWasReported;
		let reportedError = null;
		const { promise: watchedInvalidation, resolve: resolveWatchedInvalidation } = createDeferred();
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		await writeFile(WATCHED_ID, 'initial');
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			plugins: {
				buildStart() {
					this.addWatchFile(WATCHED_ID);
				}
			},
			watch: {
				onInvalidate(id) {
					// The initial scan of the added watch file must not resolve the
					// handshake before the change was triggered.
					if (id === WATCHED_ID && hasWrittenWatchedFile) {
						resolveWatchedInvalidation();
					}
				}
			}
		});
		// The change event is observed through the persistent watcher
		// listeners: the run below fails before its build replaces the plugin
		// event listeners of the previous run.
		watcher.on('change', id => {
			announcedIds.push(id);
		});
		await withTimeout(
			new Promise((resolve, reject) => {
				watcher.on('event', async event => {
					if (event.code === 'BUNDLE_END') {
						await event.result.close();
					}
					if (event.code === 'END' && !isInitialRunCompleted) {
						isInitialRunCompleted = true;
						await wait(100);
						atomicWriteFileSync(ENTRY_FILE, 'export default 44;');
						return;
					}
					if (
						event.code === 'BUNDLE_START' &&
						isInitialRunCompleted &&
						!hasTriggeredFailingRebuild
					) {
						hasTriggeredFailingRebuild = true;
						// This change arrives while the run is active, so it can only
						// request a rerun. The error reporting below must not wipe its
						// announcement.
						hasWrittenWatchedFile = true;
						writeFileSync(WATCHED_ID, 'updated');
						await withTimeout(watchedInvalidation, 5000, () => {
							throw new Error('the change of the watched file was not detected');
						});
						throw new Error('listener failed');
					}
					if (event.code === 'ERROR') {
						reportedError = event.error;
						if (event.error.message !== 'listener failed') {
							reject(
								new Error(
									`the failing rebuild reported an unexpected error: ${event.error.message}`
								)
							);
							return;
						}
						announcedIdCountWhenErrorWasReported = announcedIds.length;
						// Give the file watcher time so its throttling does not
						// swallow the notification for the recovery write below.
						// Another change then triggers the recovery run that
						// announces the change from above.
						await wait(300);
						atomicWriteFileSync(ENTRY_FILE, 'export default 45;');
					}
					if (
						event.code === 'BUNDLE_END' &&
						announcedIdCountWhenErrorWasReported !== undefined &&
						run(BUNDLE_FILE) === 45
					) {
						resolve();
					}
				});
			}),
			10_000,
			() => {
				throw new Error('the recovery run was not completed');
			}
		);
		assert.strictEqual(reportedError.message, 'listener failed');
		assert.strictEqual(run(BUNDLE_FILE), 45);
		const announcedAfterError = announcedIds.slice(announcedIdCountWhenErrorWasReported);
		assert.ok(
			announcedAfterError.includes(WATCHED_ID),
			`the change that arrived during the failed run was not announced: ${announcedIds}`
		);
	});

	it('rebuilds without another change when a run fails with a pending rerun', async () => {
		const announcedIds = [];
		let hasTriggeredFailingRebuild = false;
		let hasWrittenEntryFileDuringRebuild = false;
		let isInitialRunCompleted = false;
		let announcedIdCountWhenErrorWasReported;
		let reportedError = null;
		const { promise: entryFileInvalidation, resolve: resolveEntryFileInvalidation } =
			createDeferred();
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			watch: {
				onInvalidate(id) {
					if (id === ENTRY_FILE && hasWrittenEntryFileDuringRebuild) {
						resolveEntryFileInvalidation();
					}
				}
			}
		});
		watcher.on('change', id => {
			announcedIds.push(id);
		});
		await withTimeout(
			new Promise((resolve, reject) => {
				watcher.on('event', async event => {
					if (event.code === 'BUNDLE_END') {
						await event.result.close();
						if (hasTriggeredFailingRebuild && run(BUNDLE_FILE) === 45) {
							resolve();
						}
					}
					if (event.code === 'END' && !isInitialRunCompleted) {
						isInitialRunCompleted = true;
						await wait(100);
						atomicWriteFileSync(ENTRY_FILE, 'export default 44;');
						return;
					}
					if (
						event.code === 'BUNDLE_START' &&
						isInitialRunCompleted &&
						!hasTriggeredFailingRebuild
					) {
						hasTriggeredFailingRebuild = true;
						await wait(300);
						// This change arrives while the run is active, so it can only
						// request a rerun. The failed run must honor that request on
						// its own instead of idling until another change arrives.
						hasWrittenEntryFileDuringRebuild = true;
						writeFileSync(ENTRY_FILE, 'export default 45;');
						await withTimeout(entryFileInvalidation, 5000, () => {
							throw new Error('the change of the entry file was not detected');
						});
						throw new Error('listener failed');
					}
					if (event.code === 'ERROR') {
						reportedError = event.error;
						if (event.error.message !== 'listener failed') {
							reject(
								new Error(
									`the failing rebuild reported an unexpected error: ${event.error.message}`
								)
							);
							return;
						}
						announcedIdCountWhenErrorWasReported = announcedIds.length;
					}
				});
			}),
			10_000,
			() => {
				throw new Error('the watcher did not rebuild after the failed run');
			}
		);
		assert.strictEqual(reportedError.message, 'listener failed');
		const announcedAfterError = announcedIds.slice(announcedIdCountWhenErrorWasReported);
		assert.ok(
			announcedAfterError.includes(ENTRY_FILE),
			`the change that arrived during the failed run was not announced: ${announcedIds}`
		);
	});

	it('rebuilds without another change when a watchChange hook fails with a pending rerun', async () => {
		let hasTriggeredFailingAnnouncement = false;
		let hasWrittenEntryFileDuringAnnouncement = false;
		let isInitialRunCompleted = false;
		let reportedError = null;
		const { promise: entryFileInvalidation, resolve: resolveEntryFileInvalidation } =
			createDeferred();
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			plugins: {
				async watchChange(id, { event }) {
					if (id !== ENTRY_FILE || event !== 'update' || hasTriggeredFailingAnnouncement) {
						return;
					}
					hasTriggeredFailingAnnouncement = true;
					// Give the file watcher time to re-arm the changed file so that
					// it observes this change: immediate follow-up changes can be
					// missed by the watcher backend.
					await wait(300);
					// This change arrives while the announcement is still held, so
					// it can only request a rerun. The failed announcement below
					// must honor that request on its own instead of idling until
					// another change arrives.
					hasWrittenEntryFileDuringAnnouncement = true;
					writeFileSync(ENTRY_FILE, 'export default 45;');
					await withTimeout(entryFileInvalidation, 5000, () => {
						throw new Error('the change of the entry file was not detected');
					});
					throw new Error('watchChange failed');
				}
			},
			watch: {
				onInvalidate(id) {
					if (id === ENTRY_FILE && hasWrittenEntryFileDuringAnnouncement) {
						resolveEntryFileInvalidation();
					}
				}
			}
		});
		await withTimeout(
			new Promise((resolve, reject) => {
				watcher.on('event', async event => {
					if (event.code === 'BUNDLE_END') {
						await event.result.close();
					}
					if (event.code === 'END' && !isInitialRunCompleted) {
						isInitialRunCompleted = true;
						await wait(100);
						atomicWriteFileSync(ENTRY_FILE, 'export default 44;');
						return;
					}
					if (event.code === 'ERROR') {
						reportedError = event.error;
						if (event.error.message !== 'watchChange failed') {
							reject(
								new Error(
									`the failing announcement reported an unexpected error: ${event.error.message}`
								)
							);
							return;
						}
					}
					if (event.code === 'BUNDLE_END' && reportedError && run(BUNDLE_FILE) === 45) {
						resolve();
					}
				});
			}),
			10_000,
			() => {
				throw new Error('the watcher did not rebuild after the failed announcement');
			}
		);
		assert.strictEqual(reportedError.message, 'watchChange failed');
		assert.strictEqual(run(BUNDLE_FILE), 45);
	});

	it('does not announce a change while the END listener of the completed run is still pending', async () => {
		const announcedIds = [];
		let announcedIdCountWhenEndListenerWasReleased;
		let isInitialRunCompleted = false;
		let hasWrittenEntryFile = false;
		const { promise: endListenerReleased, resolve: resolveEndListenerReleased } = createDeferred();
		const { promise: entryFileInvalidation, resolve: resolveEntryFileInvalidation } =
			createDeferred();
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			watch: {
				onInvalidate(id) {
					if (id === ENTRY_FILE && hasWrittenEntryFile) {
						resolveEntryFileInvalidation();
					}
				}
			}
		});
		watcher.on('change', id => {
			announcedIds.push(id);
		});
		await withTimeout(
			new Promise(resolve => {
				watcher.on('event', async event => {
					if (event.code === 'BUNDLE_END') {
						await event.result.close();
					}
					if (event.code === 'END' && !isInitialRunCompleted) {
						isInitialRunCompleted = true;
						// Give the file watcher time to re-arm the entry file so
						// that it observes this change: immediate follow-up
						// changes can be missed by the watcher backend.
						await wait(300);
						// This change is observed while the END event is still
						// being handled: it must not be announced before this
						// handler is done.
						hasWrittenEntryFile = true;
						writeFileSync(ENTRY_FILE, 'export default 43;');
						await withTimeout(entryFileInvalidation, 5000, () => {
							throw new Error('the change of the entry file was not detected');
						});
						// Give a potentially overlapping next cycle time to
						// announce the change before its absence is asserted.
						await wait(400);
						announcedIdCountWhenEndListenerWasReleased = announcedIds.length;
						resolveEndListenerReleased();
					}
					if (event.code === 'BUNDLE_END' && isInitialRunCompleted && run(BUNDLE_FILE) === 43) {
						resolve();
					}
				});
			}),
			10_000,
			() => {
				throw new Error('the watcher did not rebuild after the END listener was released');
			}
		);
		await withTimeout(endListenerReleased, 5000, () => {
			throw new Error('the END listener did not complete');
		});
		assert.strictEqual(
			announcedIdCountWhenEndListenerWasReleased,
			0,
			'the change was announced while the END listener was still pending'
		);
		assert.ok(
			announcedIds.includes(ENTRY_FILE),
			`the change was not announced after the END listener was released: ${announcedIds}`
		);
	});

	it('does not announce a change while the ERROR listener of a failed run is still pending', async () => {
		const announcedIds = [];
		let hasTriggeredFailingRebuild = false;
		let hasWrittenEntryFile = false;
		let isInitialRunCompleted = false;
		let announcedIdCountWhenErrorWasReported;
		let announcedIdCountWhenErrorListenerWasReleased;
		let reportedError = null;
		const { promise: errorListenerReleased, resolve: resolveErrorListenerReleased } =
			createDeferred();
		const { promise: entryFileInvalidation, resolve: resolveEntryFileInvalidation } =
			createDeferred();
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			watch: {
				onInvalidate(id) {
					if (id === ENTRY_FILE && hasWrittenEntryFile) {
						resolveEntryFileInvalidation();
					}
				}
			}
		});
		watcher.on('change', id => {
			announcedIds.push(id);
		});
		await withTimeout(
			new Promise((resolve, reject) => {
				watcher.on('event', async event => {
					if (event.code === 'BUNDLE_END') {
						await event.result.close();
						if (hasTriggeredFailingRebuild && run(BUNDLE_FILE) === 45) {
							resolve();
						}
					}
					if (event.code === 'END' && !isInitialRunCompleted) {
						isInitialRunCompleted = true;
						await wait(100);
						atomicWriteFileSync(ENTRY_FILE, 'export default 44;');
						return;
					}
					if (
						event.code === 'BUNDLE_START' &&
						isInitialRunCompleted &&
						!hasTriggeredFailingRebuild
					) {
						hasTriggeredFailingRebuild = true;
						throw new Error('listener failed');
					}
					if (event.code === 'ERROR') {
						reportedError = event.error;
						if (event.error.message !== 'listener failed') {
							reject(
								new Error(
									`the failing rebuild reported an unexpected error: ${event.error.message}`
								)
							);
							return;
						}
						announcedIdCountWhenErrorWasReported = announcedIds.length;
						// Give the file watcher time to re-arm the changed file
						// so that it observes this change: immediate follow-up
						// changes can be missed by the watcher backend.
						await wait(300);
						// This change is observed while the ERROR event is
						// still being handled: it must not be announced before
						// this handler is done.
						hasWrittenEntryFile = true;
						writeFileSync(ENTRY_FILE, 'export default 45;');
						await withTimeout(entryFileInvalidation, 5000, () => {
							throw new Error('the change of the entry file was not detected');
						});
						// Give a potentially overlapping next cycle time to
						// announce the change before its absence is asserted.
						await wait(400);
						announcedIdCountWhenErrorListenerWasReleased = announcedIds.length;
						resolveErrorListenerReleased();
					}
				});
			}),
			10_000,
			() => {
				throw new Error('the watcher did not rebuild after the ERROR listener was released');
			}
		);
		await withTimeout(errorListenerReleased, 5000, () => {
			throw new Error('the ERROR listener did not complete');
		});
		assert.strictEqual(reportedError.message, 'listener failed');
		assert.strictEqual(
			announcedIdCountWhenErrorListenerWasReleased,
			announcedIdCountWhenErrorWasReported,
			'the change was announced while the ERROR listener was still pending'
		);
		assert.ok(
			announcedIds.slice(announcedIdCountWhenErrorListenerWasReleased).includes(ENTRY_FILE),
			`the change was not announced after the ERROR listener was released: ${announcedIds}`
		);
	});

	it('does not announce a change while the ERROR listener of a failed change announcement is still pending', async () => {
		const announcedIds = [];
		let hasTriggeredFailingAnnouncement = false;
		let hasWrittenEntryFile = false;
		let isInitialRunCompleted = false;
		let announcedIdCountWhenErrorWasReported;
		let announcedIdCountWhenErrorListenerWasReleased;
		let reportedError = null;
		const { promise: errorListenerReleased, resolve: resolveErrorListenerReleased } =
			createDeferred();
		const { promise: entryFileInvalidation, resolve: resolveEntryFileInvalidation } =
			createDeferred();
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			plugins: {
				watchChange(id) {
					if (id !== ENTRY_FILE || hasTriggeredFailingAnnouncement) return;
					hasTriggeredFailingAnnouncement = true;
					throw new Error('watchChange failed');
				}
			},
			watch: {
				onInvalidate(id) {
					if (id === ENTRY_FILE && hasWrittenEntryFile) {
						resolveEntryFileInvalidation();
					}
				}
			}
		});
		watcher.on('change', id => {
			announcedIds.push(id);
		});
		await withTimeout(
			new Promise((resolve, reject) => {
				watcher.on('event', async event => {
					if (event.code === 'BUNDLE_END') {
						await event.result.close();
						if (hasTriggeredFailingAnnouncement && run(BUNDLE_FILE) === 45) {
							resolve();
						}
					}
					if (event.code === 'END' && !isInitialRunCompleted) {
						isInitialRunCompleted = true;
						await wait(100);
						atomicWriteFileSync(ENTRY_FILE, 'export default 44;');
						return;
					}
					if (event.code === 'ERROR') {
						reportedError = event.error;
						if (event.error.message !== 'watchChange failed') {
							reject(
								new Error(
									`the failing announcement reported an unexpected error: ${event.error.message}`
								)
							);
							return;
						}
						announcedIdCountWhenErrorWasReported = announcedIds.length;
						// Give the file watcher time to re-arm the changed file
						// so that it observes this change: immediate follow-up
						// changes can be missed by the watcher backend.
						await wait(300);
						// This change is observed while the ERROR event is
						// still being handled: it must not be announced before
						// this handler is done.
						hasWrittenEntryFile = true;
						writeFileSync(ENTRY_FILE, 'export default 45;');
						await withTimeout(entryFileInvalidation, 5000, () => {
							throw new Error('the change of the entry file was not detected');
						});
						// Give a potentially overlapping next cycle time to
						// announce the change before its absence is asserted.
						await wait(400);
						announcedIdCountWhenErrorListenerWasReleased = announcedIds.length;
						resolveErrorListenerReleased();
					}
				});
			}),
			10_000,
			() => {
				throw new Error('the watcher did not rebuild after the ERROR listener was released');
			}
		);
		await withTimeout(errorListenerReleased, 5000, () => {
			throw new Error('the ERROR listener did not complete');
		});
		assert.strictEqual(reportedError.message, 'watchChange failed');
		assert.strictEqual(
			announcedIdCountWhenErrorListenerWasReleased,
			announcedIdCountWhenErrorWasReported,
			'the change was announced while the ERROR listener was still pending'
		);
		assert.ok(
			announcedIds.slice(announcedIdCountWhenErrorListenerWasReleased).includes(ENTRY_FILE),
			`the change was not announced after the ERROR listener was released: ${announcedIds}`
		);
	});

	it('does not announce a change while the sibling of a failed change listener is still pending', async () => {
		const announcedIds = [];
		let announcedIdCountWhenChangeWasObserved;
		let hasFailedChangeListener = false;
		let hasHeldChangeListener = false;
		let hasWrittenEntryFile = false;
		let isInitialRunCompleted = false;
		let reportedError = null;
		const { promise: firstChangeObserved, resolve: resolveFirstChangeObserved } = createDeferred();
		const { promise: pendingListenerReleased, resolve: resolvePendingListenerReleased } =
			createDeferred();
		const { promise: recoveryRunCompleted, resolve: resolveRecoveryRunCompleted } =
			createDeferred();
		const { promise: entryFileInvalidation, resolve: resolveEntryFileInvalidation } =
			createDeferred();
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			watch: {
				onInvalidate(id) {
					if (id === ENTRY_FILE && hasWrittenEntryFile) {
						resolveEntryFileInvalidation();
					}
				}
			}
		});
		watcher.on('change', id => {
			announcedIds.push(id);
		});
		watcher.on('change', async () => {
			if (!hasHeldChangeListener) {
				hasHeldChangeListener = true;
				announcedIdCountWhenChangeWasObserved = announcedIds.length;
				resolveFirstChangeObserved();
				await withTimeout(pendingListenerReleased, 10_000, () => {
					throw new Error('the pending change listener was never released');
				});
			}
		});
		watcher.on('change', () => {
			if (!hasFailedChangeListener) {
				hasFailedChangeListener = true;
				throw new Error('change listener failed');
			}
		});
		watcher.on('event', async event => {
			if (event.code === 'BUNDLE_END') {
				await event.result.close();
				if (run(BUNDLE_FILE) === 45) {
					resolveRecoveryRunCompleted();
				}
			}
			if (event.code === 'END' && !isInitialRunCompleted) {
				isInitialRunCompleted = true;
				await wait(100);
				atomicWriteFileSync(ENTRY_FILE, 'export default 44;');
				return;
			}
			if (event.code === 'ERROR') {
				reportedError = event.error;
			}
		});
		await withTimeout(firstChangeObserved, 5000, () => {
			throw new Error('the failed change listener was not called');
		});
		// Give the file watcher time to re-arm the changed file so that it
		// observes this change: immediate follow-up changes can be missed by
		// the watcher backend.
		await wait(300);
		hasWrittenEntryFile = true;
		writeFileSync(ENTRY_FILE, 'export default 45;');
		await withTimeout(entryFileInvalidation, 5000, () => {
			throw new Error('the change of the entry file was not detected');
		});
		// Give a potentially overlapping next cycle time to announce the change
		// before its absence is asserted.
		await wait(400);
		const announcedIdCountWhenPendingListenerWasReleased = announcedIds.length;
		resolvePendingListenerReleased();
		assert.strictEqual(
			announcedIdCountWhenPendingListenerWasReleased,
			announcedIdCountWhenChangeWasObserved,
			'the change was announced while the sibling of the failed change listener was still pending'
		);
		await withTimeout(recoveryRunCompleted, 10_000, () => {
			throw new Error('the watcher did not rebuild after the pending change listener was released');
		});
		assert.strictEqual(reportedError.message, 'change listener failed');
		assert.ok(
			announcedIds.slice(announcedIdCountWhenPendingListenerWasReleased).includes(ENTRY_FILE),
			`the change was not announced after the pending change listener was released: ${announcedIds}`
		);
	});

	it('does not honor a pending rerun when the error reporting fails', async () => {
		const eventCodes = [];
		let hasTriggeredFailingRebuild = false;
		let hasWrittenEntryFileDuringRebuild = false;
		let isInitialRunCompleted = false;
		let reportedError = null;
		const { promise: errorReportFailed, resolve: resolveErrorReportFailed } = createDeferred();
		const { promise: recoveryRunCompleted, resolve: resolveRecoveryRunCompleted } =
			createDeferred();
		const { promise: entryFileInvalidation, resolve: resolveEntryFileInvalidation } =
			createDeferred();
		const unhandledRejections = [];
		const onUnhandledRejection = reason => {
			unhandledRejections.push(reason);
		};
		process.on('unhandledRejection', onUnhandledRejection);
		const otherRejectionListeners = process
			.listeners('unhandledRejection')
			.filter(listener => listener !== onUnhandledRejection);
		for (const listener of otherRejectionListeners) {
			process.removeListener('unhandledRejection', listener);
		}
		try {
			await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
			watcher = rollup.watch({
				input: ENTRY_FILE,
				output: {
					file: BUNDLE_FILE,
					format: 'cjs',
					exports: 'auto'
				},
				watch: {
					onInvalidate(id) {
						if (id === ENTRY_FILE && hasWrittenEntryFileDuringRebuild) {
							resolveEntryFileInvalidation();
						}
					}
				}
			});
			watcher.on('event', event => eventCodes.push(event.code));
			watcher.on('event', async event => {
				if (event.code === 'BUNDLE_END') {
					await event.result.close();
				}
				if (event.code === 'END' && !isInitialRunCompleted) {
					isInitialRunCompleted = true;
					await wait(100);
					atomicWriteFileSync(ENTRY_FILE, 'export default 44;');
					return;
				}
				if (event.code === 'BUNDLE_START' && isInitialRunCompleted && !hasTriggeredFailingRebuild) {
					hasTriggeredFailingRebuild = true;
					await wait(300);
					// This change arrives while the run is active, so it can only
					// request a rerun.
					hasWrittenEntryFileDuringRebuild = true;
					writeFileSync(ENTRY_FILE, 'export default 45;');
					await withTimeout(entryFileInvalidation, 5000, () => {
						throw new Error('the change of the entry file was not detected');
					});
					await wait(300);
					throw new Error('listener failed');
				}
				if (event.code === 'ERROR') {
					reportedError = event.error;
					resolveErrorReportFailed();
					throw new Error('reporting failed');
				}
				if (event.code === 'END' && hasTriggeredFailingRebuild && run(BUNDLE_FILE) === 46) {
					resolveRecoveryRunCompleted();
				}
			});
			await withTimeout(errorReportFailed, 5000, () => {
				throw new Error('the error report did not fail');
			});
			assert.strictEqual(
				reportedError.message,
				'listener failed',
				`the failing rebuild reported an unexpected error: ${reportedError.message}`
			);
			await wait(400);
			assert.strictEqual(
				eventCodes.filter(code => code === 'START').length,
				2,
				'the pending rerun was honored despite the failed error reporting'
			);
			atomicWriteFileSync(ENTRY_FILE, 'export default 46;');
			await withTimeout(recoveryRunCompleted, 10_000, () => {
				throw new Error('the recovery run was not completed');
			});
			assert.strictEqual(
				eventCodes.filter(code => code === 'START').length,
				3,
				'the watcher did not recover with a fresh change after the failed error reporting'
			);
			assert.strictEqual(run(BUNDLE_FILE), 46);
			assert.deepStrictEqual(
				unhandledRejections.map(reason => reason?.message),
				['reporting failed'],
				`the failed error reporting produced unexpected rejections: ${unhandledRejections}`
			);
		} finally {
			process.off('unhandledRejection', onUnhandledRejection);
			for (const listener of otherRejectionListeners) {
				process.on('unhandledRejection', listener);
			}
		}
	});

	it('announces changes to and closes the plugins of the last build when a run fails before building', async () => {
		const announcedIds = [];
		const pluginChangeIds = [];
		let announcedIdCountWhenRunFailed;
		let closeWatcherRuns = 0;
		let failNextStart = false;
		let hasStartedRecoveryBuild = false;
		let isInitialRunCompleted = false;
		let pluginChangeCountWhenRunFailed;
		let pluginChangeIdsBeforeRecoveryBuild;
		let announcedIdsBeforeRecoveryBuild;
		let reportedError = null;
		const { promise: recoveryBuildStarted, resolve: resolveRecoveryBuildStarted } =
			createDeferred();
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			plugins: {
				watchChange(id) {
					pluginChangeIds.push(id);
				},
				closeWatcher() {
					closeWatcherRuns++;
				}
			}
		});
		watcher.on('change', id => {
			announcedIds.push(id);
		});
		watcher.on('event', async event => {
			if (event.code === 'BUNDLE_END') {
				await event.result.close();
			}
			if (event.code === 'END' && !isInitialRunCompleted) {
				isInitialRunCompleted = true;
				failNextStart = true;
				await wait(100);
				atomicWriteFileSync(ENTRY_FILE, 'export default 44;');
				return;
			}
			if (event.code === 'START' && failNextStart) {
				failNextStart = false;
				throw new Error('START listener failed');
			}
			if (event.code === 'ERROR' && reportedError === null) {
				reportedError = event.error;
				pluginChangeCountWhenRunFailed = pluginChangeIds.length;
				announcedIdCountWhenRunFailed = announcedIds.length;
				await wait(300);
				atomicWriteFileSync(ENTRY_FILE, 'export default 45;');
				return;
			}
			if (event.code === 'BUNDLE_START' && !hasStartedRecoveryBuild && reportedError !== null) {
				hasStartedRecoveryBuild = true;
				pluginChangeIdsBeforeRecoveryBuild = pluginChangeIds.slice(pluginChangeCountWhenRunFailed);
				announcedIdsBeforeRecoveryBuild = announcedIds.slice(announcedIdCountWhenRunFailed);
				await watcher.close();
				resolveRecoveryBuildStarted();
			}
		});
		await withTimeout(recoveryBuildStarted, 10_000, () => {
			throw new Error('the recovery build was not started');
		});
		assert.strictEqual(reportedError.message, 'START listener failed');
		assert.ok(
			announcedIdsBeforeRecoveryBuild.includes(ENTRY_FILE),
			`the change was not announced to the user listeners: ${announcedIdsBeforeRecoveryBuild}`
		);
		assert.ok(
			pluginChangeIdsBeforeRecoveryBuild.includes(ENTRY_FILE),
			`the change was not announced to the plugins: ${pluginChangeIdsBeforeRecoveryBuild}`
		);
		assert.strictEqual(
			closeWatcherRuns,
			1,
			'the closeWatcher hook of the last build was not called'
		);
	});

	it('keeps notifying the plugins of a config that was not rebuilt', async () => {
		const otherConfigChangeIds = [];
		let otherConfigChangeCountAfterPartialRebuild;
		let otherConfigCloseWatcherRuns = 0;
		const MAIN1 = path.join(INPUT_DIR, 'main1.js');
		const MAIN2 = path.join(INPUT_DIR, 'main2.js');
		await copy(path.join(SAMPLES_DIR, 'multiple'), INPUT_DIR);
		watcher = rollup.watch([
			{
				input: MAIN1,
				output: { file: BUNDLE_FILE, format: 'cjs', exports: 'auto' }
			},
			{
				input: MAIN2,
				output: {
					file: path.join(OUTPUT_DIR, 'other-bundle.js'),
					format: 'cjs',
					exports: 'auto'
				},
				plugins: {
					watchChange(id) {
						otherConfigChangeIds.push(id);
					},
					closeWatcher() {
						otherConfigCloseWatcherRuns++;
					}
				}
			}
		]);
		await sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => atomicWriteFileSync(MAIN1, 'export default 44;'),
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				otherConfigChangeCountAfterPartialRebuild = otherConfigChangeIds.length;
				atomicWriteFileSync(MAIN1, 'export default 45;');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 45);
				assert.ok(
					otherConfigChangeIds.length > otherConfigChangeCountAfterPartialRebuild,
					'the plugins of the non-rebuilt config were not notified'
				);
			}
		]);
		await watcher.close();
		assert.strictEqual(otherConfigCloseWatcherRuns, 1);
	});

	it('does not schedule the recovery run when the watcher is closed while the error is reported', async () => {
		let buildStarts = 0;
		let hasTriggeredFailingRebuild = false;
		let hasWrittenEntryFileDuringRebuild = false;
		let isInitialRunCompleted = false;
		let reportedError = null;
		const { promise: entryFileInvalidation, resolve: resolveEntryFileInvalidation } =
			createDeferred();
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			plugins: {
				buildStart() {
					buildStarts++;
				}
			},
			watch: {
				onInvalidate(id) {
					if (id === ENTRY_FILE && hasWrittenEntryFileDuringRebuild) {
						resolveEntryFileInvalidation();
					}
				}
			}
		});
		await withTimeout(
			new Promise((resolve, reject) => {
				watcher.on('event', async event => {
					if (event.code === 'END' && !isInitialRunCompleted) {
						isInitialRunCompleted = true;
						await wait(100);
						atomicWriteFileSync(ENTRY_FILE, 'export default 44;');
						return;
					}
					if (
						event.code === 'BUNDLE_START' &&
						isInitialRunCompleted &&
						!hasTriggeredFailingRebuild
					) {
						hasTriggeredFailingRebuild = true;
						await wait(300);
						// This change arrives while the run is active, so it only
						// requests a rerun that the failed run honors below.
						hasWrittenEntryFileDuringRebuild = true;
						writeFileSync(ENTRY_FILE, 'export default 45;');
						await withTimeout(entryFileInvalidation, 5000, () => {
							throw new Error('the change of the entry file was not detected');
						});
						throw new Error('listener failed');
					}
					if (event.code === 'ERROR') {
						reportedError = event.error;
						if (event.error.message !== 'listener failed') {
							reject(
								new Error(
									`the failing rebuild reported an unexpected error: ${event.error.message}`
								)
							);
							return;
						}
						// Closing while the error is reported leaves the pending
						// rerun: honoring it must not schedule another build.
						await watcher.close();
						resolve();
					}
				});
			}),
			10_000,
			() => {
				throw new Error('the watcher was not closed while its error was reported');
			}
		);
		assert.strictEqual(reportedError.message, 'listener failed');
		await wait(400);
		assert.strictEqual(buildStarts, 1);
	});

	it('recovers from an error even when erroring entry was "renamed" (#38)', async () => {
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			}
		});
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 42);
				unlinkSync(ENTRY_FILE);
				atomicWriteFileSync(ENTRY_FILE, 'export nope;');
			},
			'START',
			'BUNDLE_START',
			"ERROR:main.js (1:7): Expected '{', got 'ident'",
			'END',
			() => {
				unlinkSync(ENTRY_FILE);
				atomicWriteFileSync(ENTRY_FILE, 'export default 43;');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 43);
			}
		]);
	});

	it('recovers from an error even when erroring dependency was "renamed" (#38)', async () => {
		await copy(path.join(SAMPLES_DIR, 'dependency'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			}
		});
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 43);
				unlinkSync(path.join(INPUT_DIR, 'dep.js'));
				atomicWriteFileSync(path.join(INPUT_DIR, 'dep.js'), 'export nope;');
			},
			'START',
			'BUNDLE_START',
			"ERROR:dep.js (1:7): Expected '{', got 'ident'",
			'END',
			() => {
				unlinkSync(path.join(INPUT_DIR, 'dep.js'));
				atomicWriteFileSync(path.join(INPUT_DIR, 'dep.js'), 'export const value = 43;');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 44);
			}
		]);
	});

	it('handles closing the watcher during a build', async () => {
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			plugins: {
				load() {
					watcher.close();
				}
			},
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			}
		});
		const events = [];
		watcher.on('event', event => events.push(event.code));
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			async () => {
				atomicWriteFileSync(ENTRY_FILE, 'export default 44;');
				await wait(400);
				assert.deepStrictEqual(events, ['START', 'BUNDLE_START']);
			}
		]);
	});

	it('handles closing the watcher during a build even if an error occurred', async () => {
		await copy(path.join(SAMPLES_DIR, 'error'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			plugins: {
				load() {
					watcher.close();
				}
			},
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			}
		});
		const events = [];
		watcher.on('event', event => events.push(event.code));
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			async () => {
				atomicWriteFileSync(ENTRY_FILE, 'export default 44;');
				await wait(400);
				assert.deepStrictEqual(events, ['START', 'BUNDLE_START']);
			}
		]);
	});

	it('does not start a build when the watcher is closed while change events are still announced', async () => {
		let buildStarts = 0;
		let isInitialRunCompleted = false;
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			plugins: {
				buildStart() {
					buildStarts++;
				},
				async watchChange() {
					// Closing the watcher while its change announcement is still
					// pending must not start the build below it.
					await watcher.close();
				}
			}
		});
		await withTimeout(
			new Promise(resolve => {
				watcher.on('event', async event => {
					if (event.code === 'END' && !isInitialRunCompleted) {
						isInitialRunCompleted = true;
						await wait(100);
						atomicWriteFileSync(ENTRY_FILE, 'export default 44;');
					}
				});
				watcher.on('close', resolve);
			}),
			10_000,
			() => {
				throw new Error('the watcher was not closed while its change events were announced');
			}
		);
		await wait(400);
		assert.strictEqual(buildStarts, 1);
	});

	it('does not announce changes to the plugins after the watcher was closed', async () => {
		const pluginChangeIds = [];
		const WATCHED_ID = path.join(INPUT_DIR, 'watched');
		let didTriggerFirstUpdate = false;
		let hasWrittenSecondUpdate = false;
		let pluginChangeCountWhenClosed = 0;
		const { promise: secondUpdateInvalidation, resolve: resolveSecondUpdateInvalidation } =
			createDeferred();
		await copy(path.join(SAMPLES_DIR, 'watch-files'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			watch: {
				onInvalidate(id) {
					if (id === WATCHED_ID && hasWrittenSecondUpdate) {
						resolveSecondUpdateInvalidation();
					}
				}
			},
			plugins: {
				buildStart() {
					this.addWatchFile(WATCHED_ID);
				},
				async watchChange(id) {
					pluginChangeIds.push(id);
					if (id === WATCHED_ID && !didTriggerFirstUpdate) {
						didTriggerFirstUpdate = true;
						await wait(300);
						hasWrittenSecondUpdate = true;
						writeFileSync(WATCHED_ID, 'second');
						await withTimeout(secondUpdateInvalidation, 5000, () => {
							throw new Error('the second change of the watched file was not detected');
						});
						await watcher.close();
						pluginChangeCountWhenClosed = pluginChangeIds.length;
					}
				}
			}
		});
		await withTimeout(
			new Promise(resolve => {
				watcher.on('event', async event => {
					if (event.code === 'END' && !didTriggerFirstUpdate) {
						await wait(100);
						atomicWriteFileSync(WATCHED_ID, 'first');
					}
				});
				watcher.on('close', resolve);
			}),
			10_000,
			() => {
				throw new Error('the watcher was not closed while its change events were announced');
			}
		);
		await wait(400);
		assert.strictEqual(
			pluginChangeIds.length,
			pluginChangeCountWhenClosed,
			'a change was announced to the plugins after the watcher was closed'
		);
	});

	it('removes onCurrentRun listeners when the next run starts', async () => {
		const currentRunChangeIds = [];
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			}
		});
		await sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				watcher.onCurrentRun('change', id => {
					currentRunChangeIds.push(id);
				});
				atomicWriteFileSync(ENTRY_FILE, 'export default 43;');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.deepStrictEqual(
					currentRunChangeIds,
					[ENTRY_FILE],
					'the onCurrentRun listener was not called for the change that started this run'
				);
				atomicWriteFileSync(ENTRY_FILE, 'export default 44;');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 44);
				assert.deepStrictEqual(
					currentRunChangeIds,
					[ENTRY_FILE],
					'the onCurrentRun listener was not removed with the previous run'
				);
			}
		]);
	});

	it('still removes the listeners when a close listener fails', async () => {
		const changeIds = [];
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			}
		});
		await withTimeout(
			new Promise(resolve => {
				watcher.on('event', event => {
					if (event.code === 'END') resolve();
				});
			}),
			10_000,
			() => {
				throw new Error('the initial build did not complete');
			}
		);
		watcher.on('change', id => {
			changeIds.push(id);
		});
		watcher.on('close', () => {
			throw new Error('close listener failed');
		});
		await assert.rejects(watcher.close(), { message: 'close listener failed' });
		await watcher.emit('change', 'some-file', { event: 'update' });
		assert.deepStrictEqual(
			changeIds,
			[],
			'the listeners were not removed after the close listener failed'
		);
	});

	it('still removes the listeners when a close listener fails on an early close', async () => {
		const changeIds = [];
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			}
		});
		watcher.on('change', id => {
			changeIds.push(id);
		});
		watcher.on('close', () => {
			throw new Error('close listener failed');
		});
		await assert.rejects(watcher.close(), { message: 'close listener failed' });
		await watcher.emit('change', 'some-file', { event: 'update' });
		assert.deepStrictEqual(
			changeIds,
			[],
			'the listeners were not removed after the close listener failed'
		);
	});

	it('does not run the initial build when the watcher is closed right away', async () => {
		let buildStarts = 0;
		let isCloseEmitted = false;
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			plugins: {
				buildStart() {
					buildStarts++;
				}
			}
		});
		watcher.on('close', () => {
			isCloseEmitted = true;
		});
		await watcher.close();
		assert.ok(isCloseEmitted, 'the close event was not emitted');
		await wait(400);
		assert.strictEqual(buildStarts, 0);
	});

	it('does not start a build when the watcher is closed while the START event is emitted', async () => {
		let buildStarts = 0;
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			plugins: {
				buildStart() {
					buildStarts++;
				}
			}
		});
		await withTimeout(
			new Promise(resolve => {
				watcher.on('event', async event => {
					if (event.code === 'START') {
						await watcher.close();
					}
				});
				watcher.on('close', resolve);
			}),
			10_000,
			() => {
				throw new Error('the watcher was not closed while the START event was emitted');
			}
		);
		await wait(400);
		assert.strictEqual(buildStarts, 0);
	});

	it('does not start a build when the watcher is closed while the BUNDLE_START event is emitted', async () => {
		let buildStarts = 0;
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			plugins: {
				buildStart() {
					buildStarts++;
				}
			}
		});
		await withTimeout(
			new Promise(resolve => {
				watcher.on('event', async event => {
					if (event.code === 'BUNDLE_START') {
						await watcher.close();
					}
				});
				watcher.on('close', resolve);
			}),
			10_000,
			() => {
				throw new Error('the watcher was not closed while the BUNDLE_START event was emitted');
			}
		);
		await wait(400);
		assert.strictEqual(buildStarts, 0);
	});

	it('does not start a build when the watcher is closed while the restart event is emitted', async () => {
		let buildStarts = 0;
		let isInitialRunCompleted = false;
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			plugins: {
				buildStart() {
					buildStarts++;
				}
			}
		});
		await withTimeout(
			new Promise(resolve => {
				watcher.on('event', async event => {
					if (event.code === 'END' && !isInitialRunCompleted) {
						isInitialRunCompleted = true;
						await wait(100);
						atomicWriteFileSync(ENTRY_FILE, 'export default 44;');
					}
				});
				watcher.on('restart', async () => {
					// Closing the watcher while its restart event is still being
					// emitted must not start the build below it.
					await watcher.close();
				});
				watcher.on('close', resolve);
			}),
			10_000,
			() => {
				throw new Error('the watcher was not closed while the restart event was emitted');
			}
		);
		await wait(400);
		assert.strictEqual(buildStarts, 1);
	});

	it('does not build the remaining configs when the watcher is closed during an earlier config', async () => {
		let buildStarts = 0;
		let otherConfigBuildStarts = 0;
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch([
			{
				input: ENTRY_FILE,
				output: {
					file: BUNDLE_FILE,
					format: 'cjs',
					exports: 'auto'
				},
				plugins: {
					buildStart() {
						buildStarts++;
					},
					load() {
						watcher.close();
					}
				}
			},
			{
				input: ENTRY_FILE,
				output: {
					file: path.join(OUTPUT_DIR, 'other-bundle.js'),
					format: 'cjs',
					exports: 'auto'
				},
				plugins: {
					buildStart() {
						otherConfigBuildStarts++;
					}
				}
			}
		]);
		await withTimeout(
			new Promise(resolve => {
				watcher.on('close', resolve);
			}),
			10_000,
			() => {
				throw new Error('the watcher was not closed during the first config');
			}
		);
		await wait(400);
		assert.strictEqual(buildStarts, 1);
		assert.strictEqual(otherConfigBuildStarts, 0);
	});

	it('stops watching files that are no longer part of the graph', async () => {
		await copy(path.join(SAMPLES_DIR, 'dependency'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			}
		});
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 43);
				atomicWriteFileSync(ENTRY_FILE, 'export default 42;');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			async () => {
				assert.strictEqual(run(BUNDLE_FILE), 42);
				let unexpectedEvent = false;
				watcher.once('event', event => {
					unexpectedEvent = event;
				});
				atomicWriteFileSync(path.join(INPUT_DIR, 'dep.js'), '= invalid');
				await wait(400);
				assert.strictEqual(unexpectedEvent, false);
			}
		]);
	});

	it('refuses to watch the output file (#15)', async () => {
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			}
		});
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 42);
				atomicWriteFileSync(ENTRY_FILE, `import '../output/bundle.js'`);
			},
			'START',
			'BUNDLE_START',
			'ERROR:Cannot import the generated bundle',
			'END',
			() => {
				atomicWriteFileSync(ENTRY_FILE, 'export default 43;');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 43);
			}
		]);
	});

	it('ignores files that are not specified in options.watch.include, if given', async () => {
		await copy(path.join(SAMPLES_DIR, 'ignored'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			watch: {
				include: [path.join(INPUT_DIR, '+(main|foo).js')]
			}
		});
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.deepStrictEqual(run(BUNDLE_FILE), {
					foo: 'foo-1',
					bar: 'bar-1'
				});
				atomicWriteFileSync(path.join(INPUT_DIR, 'foo.js'), `export default 'foo-2';`);
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			async () => {
				assert.deepStrictEqual(run(BUNDLE_FILE), {
					foo: 'foo-2',
					bar: 'bar-1'
				});
				let unexpectedEvent = false;
				watcher.once('event', event => {
					unexpectedEvent = event;
				});
				atomicWriteFileSync(path.join(INPUT_DIR, 'bar.js'), "export default 'bar-2';");
				await wait(400);
				assert.deepStrictEqual(run(BUNDLE_FILE), {
					foo: 'foo-2',
					bar: 'bar-1'
				});
				assert.strictEqual(unexpectedEvent, false);
			}
		]);
	});

	it('ignores files that are specified in options.watch.exclude, if given', async () => {
		await copy(path.join(SAMPLES_DIR, 'ignored'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			watch: {
				exclude: [path.join(INPUT_DIR, 'bar.js')]
			}
		});
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.deepStrictEqual(run(BUNDLE_FILE), {
					foo: 'foo-1',
					bar: 'bar-1'
				});
				atomicWriteFileSync(path.join(INPUT_DIR, 'foo.js'), `export default 'foo-2';`);
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			async () => {
				assert.deepStrictEqual(run(BUNDLE_FILE), {
					foo: 'foo-2',
					bar: 'bar-1'
				});
				let unexpectedEvent = false;
				watcher.once('event', event => {
					unexpectedEvent = event;
				});
				atomicWriteFileSync(path.join(INPUT_DIR, 'bar.js'), "export default 'bar-2';");
				await wait(400);
				assert.deepStrictEqual(run(BUNDLE_FILE), {
					foo: 'foo-2',
					bar: 'bar-1'
				});
				assert.strictEqual(unexpectedEvent, false);
			}
		]);
	});

	it('only rebuilds the appropriate configs', async () => {
		await copy(path.join(SAMPLES_DIR, 'multiple'), INPUT_DIR);
		await wait(100);
		watcher = rollup.watch([
			{
				input: path.join(INPUT_DIR, 'main1.js'),
				output: {
					file: path.join(OUTPUT_DIR, 'bundle1.js'),
					format: 'cjs',
					exports: 'auto'
				}
			},
			{
				input: path.join(INPUT_DIR, 'main2.js'),
				output: {
					file: path.join(OUTPUT_DIR, 'bundle2.js'),
					format: 'cjs',
					exports: 'auto'
				}
			}
		]);
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.deepStrictEqual(run(path.join(OUTPUT_DIR, 'bundle1.js')), 42);
				assert.deepStrictEqual(run(path.join(OUTPUT_DIR, 'bundle2.js')), 43);
				atomicWriteFileSync(path.join(INPUT_DIR, 'main2.js'), 'export default 44');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.deepStrictEqual(run(path.join(OUTPUT_DIR, 'bundle1.js')), 42);
				assert.deepStrictEqual(run(path.join(OUTPUT_DIR, 'bundle2.js')), 44);
			}
		]);
	});

	it('allows watching only some configs', async () => {
		await copy(path.join(SAMPLES_DIR, 'multiple'), INPUT_DIR);
		await wait(100);
		watcher = rollup.watch([
			{
				input: path.join(INPUT_DIR, 'main1.js'),
				watch: false,
				output: {
					file: path.join(OUTPUT_DIR, 'bundle1.js'),
					format: 'cjs',
					exports: 'auto'
				}
			},
			{
				input: path.join(INPUT_DIR, 'main2.js'),
				output: {
					file: path.join(OUTPUT_DIR, 'bundle2.js'),
					format: 'cjs',
					exports: 'auto'
				}
			}
		]);
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(
					existsSync(path.resolve(__dirname, path.join(OUTPUT_DIR, 'bundle1.js'))),
					false
				);
				assert.strictEqual(
					existsSync(path.resolve(__dirname, path.join(OUTPUT_DIR, 'bundle2.js'))),
					true
				);
				assert.deepStrictEqual(run(path.join(OUTPUT_DIR, 'bundle2.js')), 43);
			}
		]);
	});

	it('respects output.globals', async () => {
		await copy(path.join(SAMPLES_DIR, 'globals'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'iife',
				globals: {
					jquery: 'jQuery'
				}
			},
			external: ['jquery']
		});
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				const generated = readFileSync(BUNDLE_FILE, {
					encoding: 'utf8'
				});
				assert.ok(/jQuery/.test(generated));
			}
		]);
	});

	it('treats filenames literally, not as globs', async () => {
		await copy(path.join(SAMPLES_DIR, 'non-glob'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			}
		});
		await withTimeout(waitForWatcherEvent(watcher, 'END'), 10_000, () => {
			throw new Error('The initial build did not finish.');
		});
		assert.strictEqual(run(BUNDLE_FILE), 42);
		const retryDeadline = Date.now() + 5000;
		// File watchers may drop changes or deliver them late, triggering unrelated
		// rebuilds, hence the change is written until a rebuild has picked it up.
		while (readBundleResult() !== 43) {
			if (Date.now() > retryDeadline) {
				throw new Error('The change to [foo]/bar.js was not picked up.');
			}
			atomicWriteFileSync(path.join(INPUT_DIR, '[foo]/bar.js'), `export const bar = 43;`);
			await Promise.race([waitForWatcherEvent(watcher, 'END'), wait(300)]);
		}
	});

	it('updates the right hashes on dependency changes', async () => {
		let dynamicName;
		let staticName;
		let chunkName;
		await copy(path.join(SAMPLES_DIR, 'hashing'), INPUT_DIR);
		watcher = rollup.watch({
			input: [path.join(INPUT_DIR, 'main-static.js'), path.join(INPUT_DIR, 'main-dynamic.js')],
			output: {
				dir: OUTPUT_DIR,
				format: 'cjs',
				exports: 'auto',
				entryFileNames: '[name].[hash].js',
				chunkFileNames: '[name].[hash].js'
			}
		});
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				[dynamicName, staticName, chunkName] = readdirSync(OUTPUT_DIR).sort();
				rmSync(OUTPUT_DIR, {
					force: true,
					recursive: true
				});

				// this should only update the hash of that particular entry point
				atomicWriteFileSync(
					path.join(INPUT_DIR, 'main-static.js'),
					"import {value} from './shared';\nexport default 2 * value;"
				);
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				const [newDynamicName, newStaticName, newChunkName] = readdirSync(OUTPUT_DIR).sort();
				rmSync(OUTPUT_DIR, {
					force: true,
					recursive: true
				});
				assert.notEqual(newStaticName, staticName);
				assert.strictEqual(newDynamicName, dynamicName);
				assert.strictEqual(newChunkName, chunkName);
				staticName = newStaticName;

				// this should update all hashes
				atomicWriteFileSync(path.join(INPUT_DIR, 'shared.js'), 'export const value = 42;');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				const [newDynamicName, newStaticName, newChunkName] = readdirSync(OUTPUT_DIR).sort();
				assert.notEqual(newStaticName, staticName);
				assert.notEqual(newDynamicName, dynamicName);
				assert.notEqual(newChunkName, chunkName);
			}
		]);
	});

	it('runs transforms again on previously erroring files that were changed back', async () => {
		const brokenFiles = new Set();
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		const INITIAL_CONTENT = 'export default 42;';
		atomicWriteFileSync(ENTRY_FILE, INITIAL_CONTENT);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			plugins: {
				transform(code, id) {
					if (code.includes('broken')) {
						brokenFiles.add(id);
						throw new Error('Broken in transform');
					}
					brokenFiles.delete(id);
				},
				generateBundle() {
					if (brokenFiles.size > 0) {
						throw new Error('Broken in generate');
					}
				}
			},
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			}
		});
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 42);
				atomicWriteFileSync(ENTRY_FILE, 'export default "broken";');
			},
			'START',
			'BUNDLE_START',
			'ERROR:Broken in transform',
			() => {
				atomicWriteFileSync(ENTRY_FILE, INITIAL_CONTENT);
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 42);
			}
		]);
	});

	it('updates the sourcemap if the load hook returns a different sourcemap with the same code', async () => {
		const { default: MagicString } = await import('magic-string');
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		const INITIAL_CONTENT =
			['// trim-start', 'export default 42;', '// trim-end'].join('\n') + '\n';
		const UPDATED_CONTENT =
			['// trim-start (updated)', '// extra line', 'export default 42;', '// trim-end'].join('\n') +
			'\n';
		atomicWriteFileSync(ENTRY_FILE, INITIAL_CONTENT);

		watcher = rollup.watch({
			input: ENTRY_FILE,
			plugins: {
				load(id) {
					this.addWatchFile(id);
					const content = readFileSync(id, 'utf8');
					const ms = new MagicString(content);
					ms.replace(/^.*\/\/\s*trim-start.*(?:\r?\n)?/m, '')
						.replace(/^.*\/\/\s*extra line(?:\r?\n)?/m, '')
						.replace(/\s*\/\/\s*trim-end.*$/m, '');
					return {
						code: ms.toString(),
						map: ms.generateMap({ hires: true, includeContent: true, source: id })
					};
				}
			},
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto',
				sourcemap: true
			}
		});
		let initialMap;
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 42);
				initialMap = JSON.parse(readFileSync(BUNDLE_FILE + '.map', 'utf8'));
				assert.strictEqual(initialMap.sourcesContent[0], INITIAL_CONTENT);
				atomicWriteFileSync(ENTRY_FILE, UPDATED_CONTENT);
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 42);
				const updatedMap = JSON.parse(readFileSync(BUNDLE_FILE + '.map', 'utf8'));
				assert.strictEqual(updatedMap.sourcesContent[0], UPDATED_CONTENT);
				assert.notStrictEqual(updatedMap.mappings, initialMap.mappings);
			}
		]);
	});

	it('skips filesystem writes when configured', async () => {
		const watchedFiles = [ENTRY_FILE, ...ADDITIONAL_WATCH_FILES];
		const watchChangeTracker = createWatchChangeTracker(watchedFiles);
		await copy(path.join(SAMPLES_DIR, 'skip-writes'), INPUT_DIR);
		await createAdditionalWatchFiles();
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			watch: {
				skipWrite: true
			},
			plugins: watchChangeTracker.plugin
		});
		watchChangeTracker.track(watcher);
		await withTimeout(waitForWatcherEvent(watcher, 'END'), 10_000, () => {
			throw new Error('The initial build did not finish.');
		});
		assert.strictEqual(existsSync(BUNDLE_FILE), false);
		const rebuilds = [
			{ changedFile: ENTRY_FILE, content: 'export default 43;', exportedValue: 43 },
			...ADDITIONAL_WATCH_FILES.map(changedFile => ({
				changedFile,
				content: 'export default 43;',
				exportedValue: 43
			})),
			{ changedFile: ENTRY_FILE, content: 'export default 44;', exportedValue: 44 }
		];
		for (const { changedFile, content, exportedValue } of rebuilds) {
			// Give the file watcher time to register and settle.
			await wait(300);
			const rebuildFinished = waitForRebuildAfterChange(watcher, changedFile);
			atomicWriteFileSync(changedFile, content);
			const bundleEndEvent = await withTimeout(rebuildFinished, 10_000, () => {
				throw new Error(`The rebuild for ${path.basename(changedFile)} did not finish.`);
			});
			assert.strictEqual(existsSync(BUNDLE_FILE), false);
			assert.strictEqual(await executeBundle(bundleEndEvent.result), exportedValue);
			watchChangeTracker.assertWatchChangeCalledPerChangeEvent();
			// still aware of its output destination
			assert.strictEqual(bundleEndEvent.output[0], path.resolve(BUNDLE_FILE));
		}
	});

	it('rebuilds immediately by default', async () => {
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		await wait(300);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			}
		});

		let startTime;
		return sequence(
			watcher,
			[
				'START',
				'BUNDLE_START',
				'BUNDLE_END',
				'END',
				() => {
					assert.strictEqual(run(BUNDLE_FILE), 42);
					atomicWriteFileSync(ENTRY_FILE, 'export default 43;');
					startTime = hrtime();
				},
				'START',
				'BUNDLE_START',
				'BUNDLE_END',
				'END',
				() => {
					assert.strictEqual(run(BUNDLE_FILE), 43);
					const timeDiff = getTimeDiffInMs(startTime);
					assert.ok(timeDiff < 400, `Time difference ${timeDiff} < 400`);
				}
			],
			0
		);
	}).retries(1);

	it('observes configured build delays', async () => {
		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch(
			[
				{
					input: ENTRY_FILE,
					output: {
						file: BUNDLE_FILE,
						format: 'cjs',
						exports: 'auto'
					}
				},
				{
					input: ENTRY_FILE,
					watch: { clearScreen: true },
					output: {
						file: BUNDLE_FILE,
						format: 'cjs',
						exports: 'auto'
					}
				},
				{
					input: ENTRY_FILE,
					watch: { buildDelay: 1000 },
					output: {
						file: BUNDLE_FILE,
						format: 'cjs',
						exports: 'auto'
					}
				},
				{
					input: ENTRY_FILE,
					watch: { buildDelay: 50 },
					output: {
						file: BUNDLE_FILE,
						format: 'cjs',
						exports: 'auto'
					}
				}
			],
			0
		);

		let startTime;
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'BUNDLE_START',
			'BUNDLE_END',
			'BUNDLE_START',
			'BUNDLE_END',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 42);
				atomicWriteFileSync(ENTRY_FILE, 'export default 43;');
				startTime = hrtime();
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'BUNDLE_START',
			'BUNDLE_END',
			'BUNDLE_START',
			'BUNDLE_END',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(run(BUNDLE_FILE), 43);
				const timeDiff = getTimeDiffInMs(startTime);
				assert.ok(timeDiff > 1000, `Time difference ${timeDiff} > 1000`);
			}
		]);
	});

	it('watches the original file name of emitted files', async () => {
		await copy(path.join(SAMPLES_DIR, 'watch-files'), INPUT_DIR);
		const WATCHED_ID = path.join(INPUT_DIR, 'watched');
		const OUTPUT_FILE_NAME = 'watched.txt';
		const OUTPUT_ID = path.join(OUTPUT_DIR, OUTPUT_FILE_NAME);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			plugins: [
				{
					name: 'test',
					buildStart() {
						this.emitFile({
							type: 'asset',
							fileName: OUTPUT_FILE_NAME,
							originalFileName: WATCHED_ID,
							source: readFileSync(WATCHED_ID).toString().trim()
						});
					}
				}
			]
		});
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(readFileSync(OUTPUT_ID).toString().trim(), 'initial');
				atomicWriteFileSync(WATCHED_ID, 'next');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(readFileSync(OUTPUT_ID).toString().trim(), 'next');
			}
		]);
	});

	it('watches a file and triggers onInvalidate', async () => {
		let onInvalidateCalled = false;
		let onInvalidateId = '';

		await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
		watcher = rollup.watch({
			input: ENTRY_FILE,
			output: {
				file: BUNDLE_FILE,
				format: 'cjs',
				exports: 'auto'
			},
			watch: {
				onInvalidate(id) {
					onInvalidateCalled = true;
					onInvalidateId = id;
				}
			}
		});
		return sequence(watcher, [
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				atomicWriteFileSync(ENTRY_FILE, 'export default 43;');
			},
			'START',
			'BUNDLE_START',
			'BUNDLE_END',
			'END',
			() => {
				assert.strictEqual(onInvalidateCalled, true);
				assert.strictEqual(onInvalidateId, ENTRY_FILE);
			}
		]);
	});

	describe('quick successive changes', () => {
		// The bundled chokidar used to silently discard changes to a file within
		// a few milliseconds of the previous change, so rollup kept the stale
		// build, see https://github.com/paulmillr/chokidar/issues/1455. These
		// tests can fail with the Node.js fs.watch backend, which Linux and
		// Windows use; on macOS, fsevents reports changes in delayed batches.
		const watchBasic = async () => {
			await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
			watcher = rollup.watch({
				input: ENTRY_FILE,
				output: {
					file: BUNDLE_FILE,
					format: 'cjs',
					exports: 'auto'
				}
			});
			await withTimeout(waitForWatcherEvent(watcher, 'END'), 10_000, () => {
				throw new Error('The initial build did not finish.');
			});
			assert.strictEqual(run(BUNDLE_FILE), 42);
		};

		const waitForBundleResult = async (expected, message) => {
			const deadline = Date.now() + 5000;
			while (readBundleResult() !== expected) {
				if (Date.now() > deadline) {
					throw new Error(`${message} The bundle returns ${readBundleResult()}.`);
				}
				await wait(50);
			}
		};

		const waitUntilChangesAreReported = async () => {
			const deadline = Date.now() + 5000;
			// File watchers may drop changes that happen before they are fully
			// initialized, hence the file is changed again until a rebuild picks it up.
			while (readBundleResult() !== 43) {
				if (Date.now() > deadline) {
					throw new Error('The change did not trigger a rebuild.');
				}
				await writeFile(ENTRY_FILE, 'export default 43;');
				await wait(300);
			}
		};

		it('rebuilds with the latest content when a file is changed twice in quick succession', async () => {
			await watchBasic();
			await waitUntilChangesAreReported();
			await writeFile(ENTRY_FILE, 'export default 44;');
			await wait(10);
			await writeFile(ENTRY_FILE, 'export default 45;');
			await waitForBundleResult(45, 'The second change was not rebuilt.');
		});

		it('rebuilds when a file is fixed right after a failed build', async () => {
			await watchBasic();
			await waitUntilChangesAreReported();
			let isErrorReported = false;
			watcher.on('event', event => {
				if (event.code === 'ERROR' && !isErrorReported) {
					isErrorReported = true;
					writeFileSync(ENTRY_FILE, 'export default 44;');
				}
			});
			await writeFile(ENTRY_FILE, 'export default {;');
			await waitForBundleResult(44, 'The fix after the failed build was not rebuilt.');
			assert.ok(isErrorReported, 'The invalid code did not fail the build.');
		});

		it('does not report a change after a quickly changed file is deleted', async () => {
			const watchedId = path.join(INPUT_DIR, 'dep');
			await writeFile(watchedId, 'initial');
			const watchedEvents = [];
			await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
			watcher = rollup.watch({
				input: ENTRY_FILE,
				output: {
					file: BUNDLE_FILE,
					format: 'cjs',
					exports: 'auto'
				},
				plugins: {
					buildStart() {
						this.addWatchFile(watchedId);
					}
				},
				watch: {
					// The atomic mode delays deletions by 100ms, so a stale change would be
					// reported before the deletion like a change seen by a slow runner.
					chokidar: { atomic: false }
				}
			});
			watcher.on('change', (id, { event }) => {
				if (id === watchedId) {
					watchedEvents.push(event);
				}
			});
			await withTimeout(waitForWatcherEvent(watcher, 'END'), 10_000, () => {
				throw new Error('The initial build did not finish.');
			});
			await waitUntilChangesAreReported();
			await writeFile(watchedId, 'first');
			await wait(10);
			await writeFile(watchedId, 'second');
			await wait(10);
			await unlink(watchedId);
			const deadline = Date.now() + 5000;
			while (!watchedEvents.includes('delete')) {
				if (Date.now() > deadline) {
					throw new Error(`The deletion was not reported. Reported events: ${watchedEvents}`);
				}
				await wait(50);
			}
			await wait(300);
			// File watchers may report the changes and the deletion as a single
			// deletion, and a slow event loop may report the second change on its
			// own, but no change may follow the deletion.
			assert.strictEqual(watchedEvents.at(-1), 'delete', `Reported events: ${watchedEvents}`);
		});
	});

	describe('addWatchFile', () => {
		it('supports adding additional watch files in plugin hooks', async () => {
			const buildEndFile = path.resolve(path.join(INPUT_DIR, 'buildEnd'));
			const buildStartFile = path.resolve(path.join(INPUT_DIR, 'buildStart'));
			const generateBundleFile = path.resolve(path.join(INPUT_DIR, 'generateBUndle'));
			const loadFile = path.resolve(path.join(INPUT_DIR, 'load'));
			const moduleParsedFile = path.resolve(path.join(INPUT_DIR, 'moduleParsed'));
			const renderChunkFile = path.resolve(path.join(INPUT_DIR, 'renderChunk'));
			const renderStartFile = path.resolve(path.join(INPUT_DIR, 'renderStart'));
			const resolveIdFile = path.resolve(path.join(INPUT_DIR, 'resolveId'));
			const transformFile = path.resolve(path.join(INPUT_DIR, 'transform'));
			const writeBundleFile = path.resolve(path.join(INPUT_DIR, 'writeBundle'));
			const watchFiles = [
				buildEndFile,
				buildStartFile,
				generateBundleFile,
				loadFile,
				moduleParsedFile,
				renderChunkFile,
				renderStartFile,
				resolveIdFile,
				transformFile,
				writeBundleFile
			];
			await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
			await Promise.all(watchFiles.map(file => writeFile(file, 'initial')));
			const missingWatchChangeIds = new Set(watchFiles);
			const { promise: allWatchChangesAnnounced, resolve: resolveAllWatchChangesAnnounced } =
				createDeferred();
			let isTrackingWatchChanges = false;

			watcher = rollup.watch({
				input: ENTRY_FILE,
				output: {
					file: BUNDLE_FILE,
					format: 'cjs',
					exports: 'auto'
				},
				plugins: {
					buildEnd() {
						this.addWatchFile(buildEndFile);
					},
					buildStart() {
						this.addWatchFile(buildStartFile);
					},
					generateBundle() {
						this.addWatchFile(generateBundleFile);
					},
					load() {
						this.addWatchFile(loadFile);
					},
					moduleParsed() {
						this.addWatchFile(moduleParsedFile);
					},
					renderChunk() {
						this.addWatchFile(renderChunkFile);
					},
					renderStart() {
						this.addWatchFile(renderStartFile);
					},
					resolveId() {
						this.addWatchFile(resolveIdFile);
					},
					transform() {
						this.addWatchFile(transformFile);
					},
					writeBundle() {
						this.addWatchFile(writeBundleFile);
					},
					watchChange(id) {
						if (
							isTrackingWatchChanges &&
							missingWatchChangeIds.delete(id) &&
							missingWatchChangeIds.size === 0
						) {
							resolveAllWatchChangesAnnounced();
						}
					}
				}
			});
			await withTimeout(waitForWatcherEvent(watcher, 'END'), 10_000, () => {
				throw new Error('The initial build did not finish.');
			});
			assert.strictEqual(run(BUNDLE_FILE), 42);
			isTrackingWatchChanges = true;
			const retryDeadline = Date.now() + 5000;
			// File watchers may drop changes that happen before they are fully
			// initialized, hence missing changes are written again until announced.
			while (missingWatchChangeIds.size > 0) {
				if (Date.now() > retryDeadline) {
					throw new Error(
						`Missing watchChange events for ${[...missingWatchChangeIds].join(', ')}`
					);
				}
				await Promise.all([...missingWatchChangeIds].map(file => writeFile(file, 'changed')));
				await Promise.race([allWatchChangesAnnounced, wait(300)]);
			}
			await withTimeout(waitForWatcherEvent(watcher, 'END'), 10_000, () => {
				throw new Error('The rebuild after the changes did not finish.');
			});
			assert.strictEqual(run(BUNDLE_FILE), 42);
		});

		it('respects changed watched files in the load hook', async () => {
			const WATCHED_ID = path.join(INPUT_DIR, 'watched');
			await copy(path.join(SAMPLES_DIR, 'watch-files'), INPUT_DIR);
			watcher = rollup.watch({
				input: ENTRY_FILE,
				output: {
					file: BUNDLE_FILE,
					format: 'cjs',
					exports: 'auto'
				},
				plugins: {
					load() {
						this.addWatchFile(WATCHED_ID);
						return `export default "${readFileSync(WATCHED_ID).toString().trim()}"`;
					}
				}
			});
			return sequence(watcher, [
				'START',
				'BUNDLE_START',
				'BUNDLE_END',
				'END',
				() => {
					assert.strictEqual(run(BUNDLE_FILE), 'initial');
					atomicWriteFileSync(WATCHED_ID, 'next');
				},
				'START',
				'BUNDLE_START',
				'BUNDLE_END',
				'END',
				() => {
					assert.strictEqual(run(BUNDLE_FILE), 'next');
				}
			]);
		});

		it('respects changed watched files in the transform hook and removes them if they are no longer watched', async () => {
			const WATCHED_ID = path.join(INPUT_DIR, 'watched');
			let addWatchFile = true;
			await copy(path.join(SAMPLES_DIR, 'watch-files'), INPUT_DIR);
			watcher = rollup.watch({
				input: ENTRY_FILE,
				output: {
					file: BUNDLE_FILE,
					format: 'cjs',
					exports: 'auto'
				},
				plugins: {
					resolveId(id) {
						if (id === 'dep') {
							return id;
						}
					},
					load(id) {
						if (id === 'dep') {
							return `throw new Error('This should not be executed);`;
						}
					},
					transform(code, id) {
						if (id.endsWith('main.js')) {
							return `export { value as default } from 'dep';`;
						} else {
							if (addWatchFile) {
								this.addWatchFile(WATCHED_ID);
							}
							return `export const value = "${readFileSync(WATCHED_ID).toString().trim()}"`;
						}
					}
				}
			});
			const events = [];
			watcher.on('event', event => events.push(event.code));
			return sequence(watcher, [
				'START',
				'BUNDLE_START',
				'BUNDLE_END',
				'END',
				() => {
					assert.strictEqual(run(BUNDLE_FILE), 'initial');
					addWatchFile = false;
					atomicWriteFileSync(WATCHED_ID, 'next');
				},
				'START',
				'BUNDLE_START',
				'BUNDLE_END',
				'END',
				async () => {
					assert.strictEqual(run(BUNDLE_FILE), 'next');
					atomicWriteFileSync(WATCHED_ID, 'other');
					events.length = 0;
					await wait(400);
					assert.deepStrictEqual(events, []);
				}
			]);
		});

		it('respects changed watched modules that are already part of the graph in the transform hook', async () => {
			await copy(path.join(SAMPLES_DIR, 'dependencies'), INPUT_DIR);
			watcher = rollup.watch({
				input: ENTRY_FILE,
				output: {
					file: BUNDLE_FILE,
					format: 'cjs',
					exports: 'auto'
				},
				plugins: {
					transform(code, id) {
						if (id.endsWith('dep1.js')) {
							this.addWatchFile(path.resolve(path.join(INPUT_DIR, 'dep2.js')));
							const text = readFileSync(path.join(INPUT_DIR, 'dep2.js')).toString().trim();
							return `export default ${JSON.stringify(text)}`;
						}
					}
				}
			});
			return sequence(watcher, [
				'START',
				'BUNDLE_START',
				'BUNDLE_END',
				'END',
				() => {
					assert.strictEqual(run(BUNDLE_FILE), `dep1: "export default 'dep2';", dep2: "dep2"`);
					atomicWriteFileSync(path.join(INPUT_DIR, 'dep2.js'), 'export default "next";');
				},
				'START',
				'BUNDLE_START',
				'BUNDLE_END',
				'END',
				() => {
					assert.strictEqual(run(BUNDLE_FILE), `dep1: "export default "next";", dep2: "next"`);
				}
			]);
		});

		it('respects changed watched directories in the transform hook', async () => {
			const WATCHED_ID = path.join(INPUT_DIR, 'watched');
			await copy(path.join(SAMPLES_DIR, 'watch-files'), INPUT_DIR);
			watcher = rollup.watch({
				input: ENTRY_FILE,
				output: {
					file: BUNDLE_FILE,
					format: 'cjs',
					exports: 'auto'
				},
				plugins: {
					transform() {
						this.addWatchFile(INPUT_DIR);
						return `export default ${existsSync(WATCHED_ID)}`;
					}
				}
			});
			return sequence(watcher, [
				'START',
				'BUNDLE_START',
				'BUNDLE_END',
				'END',
				() => {
					assert.strictEqual(run(BUNDLE_FILE), true);
					unlinkSync(WATCHED_ID);
				},
				'START',
				'BUNDLE_START',
				'BUNDLE_END',
				'END',
				() => {
					assert.strictEqual(run(BUNDLE_FILE), false);
					watcher.close();
				}
			]);
		});

		it('respects initially missing added watched files', async () => {
			const watchedId = path.join(INPUT_DIR, 'dep');
			await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
			watcher = rollup.watch({
				input: ENTRY_FILE,
				output: {
					file: BUNDLE_FILE,
					format: 'cjs',
					exports: 'auto'
				},
				plugins: {
					transform() {
						this.addWatchFile(watchedId);
						return `export default ${existsSync(watchedId)}`;
					}
				}
			});
			await withTimeout(waitForWatcherEvent(watcher, 'END'), 10_000, () => {
				throw new Error('The initial build did not finish.');
			});
			assert.strictEqual(run(BUNDLE_FILE), false);
			const retryDeadline = Date.now() + 5000;
			// File watchers may drop changes that happen before they are fully
			// initialized, and watcher start-up can trigger spurious additional
			// rebuilds, hence the file is created again until a rebuild picks
			// up its existence.
			while (readBundleResult() !== true) {
				if (Date.now() > retryDeadline) {
					throw new Error('The creation of the watched file did not trigger a rebuild.');
				}
				atomicWriteFileSync(watchedId, '');
				await wait(300);
			}
		});

		it('reports the creation of initially missing watched files when several of them are in the same directory', async () => {
			const extensionlessWatchId = path.join(INPUT_DIR, 'dep');
			const watchedId = path.join(INPUT_DIR, 'dep.js');
			let writtenBundleCount = 0;
			let isCreationReported = false;
			const { promise: creationReported, resolve: resolveCreationReported } = createDeferred();
			await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
			watcher = rollup.watch({
				input: ENTRY_FILE,
				output: {
					file: BUNDLE_FILE,
					format: 'cjs',
					exports: 'auto'
				},
				plugins: {
					buildStart() {
						// The extension-less resolution candidate is registered one
						// build before the file that is actually created so that
						// its directory listener reliably wins chokidar's shared
						// directory throttle. Like theme/theme.js in
						// https://github.com/rollup/rollup/issues/6574, it is never
						// created itself.
						this.addWatchFile(extensionlessWatchId);
						if (writtenBundleCount > 0) {
							this.addWatchFile(watchedId);
						}
					},
					writeBundle() {
						writtenBundleCount++;
					},
					watchChange(id) {
						// When the initial creation is dropped by the file watcher,
						// rewrites are reported as updates, so any event proves
						// that the missing file is watched.
						if (id === watchedId) {
							isCreationReported = true;
							resolveCreationReported();
						}
					}
				}
			});
			await withTimeout(waitForWatcherEvent(watcher, 'END'), 10_000, () => {
				throw new Error('The initial build did not finish.');
			});
			const registrationDeadline = Date.now() + 5000;
			while (writtenBundleCount < 2) {
				if (Date.now() > registrationDeadline) {
					throw new Error('The rebuild to register the second watched file did not start.');
				}
				atomicWriteFileSync(ENTRY_FILE, 'export default 43;');
				await wait(300);
			}
			const retryDeadline = Date.now() + 5000;
			// File watchers may drop changes that happen before they are fully
			// initialized, hence the file is created again until the creation is reported.
			while (!isCreationReported) {
				if (Date.now() > retryDeadline) {
					throw new Error('The creation of the watched file was not reported.');
				}
				atomicWriteFileSync(watchedId, '');
				await Promise.race([creationReported, wait(300)]);
			}
			await withTimeout(waitForWatcherEvent(watcher, 'END'), 10_000, () => {
				throw new Error('The rebuild after the creation did not finish.');
			});
		});

		it('respects unlinked and re-added watched files', async () => {
			await copy(path.join(SAMPLES_DIR, 'basic'), INPUT_DIR);
			await writeFile(path.join(INPUT_DIR, 'dep'), '');
			watcher = rollup.watch({
				input: ENTRY_FILE,
				output: {
					file: BUNDLE_FILE,
					format: 'cjs',
					exports: 'auto'
				},
				plugins: {
					transform() {
						this.addWatchFile(path.join(INPUT_DIR, 'dep'));
						return `export default ${existsSync(path.join(INPUT_DIR, 'dep'))}`;
					}
				}
			});
			return sequence(watcher, [
				'START',
				'BUNDLE_START',
				'BUNDLE_END',
				'END',
				() => {
					assert.strictEqual(run(BUNDLE_FILE), true);
					unlinkSync(path.join(INPUT_DIR, 'dep'));
				},
				'START',
				'BUNDLE_START',
				'BUNDLE_END',
				'END',
				() => {
					assert.strictEqual(run(BUNDLE_FILE), false);
					atomicWriteFileSync(path.join(INPUT_DIR, 'dep'), '');
				},
				'START',
				'BUNDLE_START',
				'BUNDLE_END',
				'END',
				() => {
					assert.strictEqual(run(BUNDLE_FILE), true);
				}
			]);
		});

		it('does not rerun the transform hook if a non-watched change triggered the re-run', async () => {
			const WATCHED_ID = path.join(INPUT_DIR, 'watched');
			let transformRuns = 0;
			await copy(path.join(SAMPLES_DIR, 'watch-files'), INPUT_DIR);
			await wait(100);
			await writeFile(path.join(INPUT_DIR, 'alsoWatched'), 'initial');
			watcher = rollup.watch({
				input: ENTRY_FILE,
				output: {
					file: BUNDLE_FILE,
					format: 'cjs',
					exports: 'auto'
				},
				plugins: {
					buildStart() {
						this.addWatchFile(path.join(INPUT_DIR, 'alsoWatched'));
					},
					transform() {
						transformRuns++;
						this.addWatchFile(WATCHED_ID);
						return `export default "${readFileSync(WATCHED_ID).toString().trim()}"`;
					}
				}
			});
			return sequence(watcher, [
				'START',
				'BUNDLE_START',
				'BUNDLE_END',
				'END',
				() => {
					assert.strictEqual(transformRuns, 1);
					atomicWriteFileSync(path.join(INPUT_DIR, 'alsoWatched'), 'next');
				},
				'START',
				'BUNDLE_START',
				'BUNDLE_END',
				'END',
				() => {
					assert.strictEqual(transformRuns, 1);
				}
			]);
		});
	});
});

function run(file) {
	const resolved = require.resolve(file);
	delete require.cache[resolved];
	return require(resolved);
}

function readBundleResult() {
	try {
		return run(BUNDLE_FILE);
	} catch {
		// The bundle may be in the middle of being written.
		return undefined;
	}
}

function createAdditionalWatchFiles() {
	return Promise.all(ADDITIONAL_WATCH_FILES.map(file => writeFile(file, '')));
}

function createWatchChangeTracker(watchedFiles) {
	let firstRebuildFailure;
	const watchedFileSet = new Set(watchedFiles);
	const changeEventCountsById = new Map();
	const watchChangeCallCountsById = new Map();
	const incrementCount = (countsById, id) => {
		countsById.set(id, (countsById.get(id) ?? 0) + 1);
	};
	const assertCountsMatch = () => {
		assert.deepStrictEqual(
			watchChangeCallCountsById,
			changeEventCountsById,
			'watchChange calls per change event'
		);
	};
	return {
		assertWatchChangeCalledPerChangeEvent() {
			if (firstRebuildFailure) throw firstRebuildFailure;
			assertCountsMatch();
		},
		plugin: {
			buildStart() {
				for (const id of watchedFiles) {
					this.addWatchFile(id);
				}
			},
			watchChange(id) {
				incrementCount(watchChangeCallCountsById, id);
				assert.ok(watchedFileSet.has(id), `Unexpected watchChange id ${id}`);
			}
		},
		track(watcher) {
			watcher.on('change', id => {
				incrementCount(changeEventCountsById, id);
			});
			watcher.on('event', event => {
				if (event.code === 'ERROR') {
					firstRebuildFailure ??= event.error;
				} else if (event.code === 'START' && !firstRebuildFailure) {
					try {
						assertCountsMatch();
					} catch (assertionError) {
						firstRebuildFailure = assertionError;
					}
				}
			});
		}
	};
}

function waitForRebuildAfterChange(watcher, changedFile) {
	return new Promise(resolve => {
		const listener = id => {
			if (id === changedFile) {
				watcher.off('change', listener);
				resolve(waitForWatcherEvent(watcher, 'BUNDLE_END'));
			}
		};
		watcher.on('change', listener);
	});
}

function waitForWatcherEvent(watcher, eventCode) {
	return new Promise((resolve, reject) => {
		const listener = event => {
			if (event.code === eventCode) {
				resolve(event);
			} else if (event.code === 'ERROR') {
				reject(event.error);
			} else {
				watcher.once('event', listener);
			}
		};
		watcher.once('event', listener);
	});
}

function sequence(watcher, events, timeout = 300) {
	const handledEvents = [];
	const allEvents = [];
	const formatEvents = () =>
		`\nHandled events:\n${handledEvents.join('\n')}\n\nWatcher events:\n${allEvents.join('\n')}`;
	watcher.on('event', event => allEvents.push(JSON.stringify(event)));
	const sequencePromise = new Promise((fulfil, reject) => {
		function go(event) {
			const next = events.shift();
			if (!next) {
				handledEvents.push('DONE');
				watcher.close();
				fulfil();
			} else if (typeof next === 'string') {
				handledEvents.push(next);
				const [eventCode, ...eventMessageParts] = next.split(':');
				const eventMessage = eventMessageParts.join(':');
				watcher.once('event', event => {
					if (event.code !== eventCode) {
						watcher.close();
						if (event.code === 'ERROR') console.log(event.error);
						reject(new Error(`Expected ${eventCode} event, got ${event.code}.${formatEvents()}`));
					} else if (
						eventCode === 'ERROR' &&
						eventMessage &&
						event.error.message !== eventMessage
					) {
						reject(
							new Error(
								`Expected to throw "${eventMessage}" but got "${event.error.message}".${formatEvents()}`
							)
						);
					} else {
						go(event);
					}
				});
			} else {
				// "next" is a function
				// This solves two problems:
				// - Sometimes a change in the function does not trigger a rebuild if
				//   it happens too quickly, i.e. shorter than 300ms after the previous
				//   change.
				// - On the flipside, sometimes a single change triggers two builds.
				//   In that case, waiting here "swallows" the second build.
				wait(timeout)
					.then(() => {
						handledEvents.push(`fn: ${JSON.stringify(event)}`);
						next(event);
						go();
					})
					.catch(error => {
						watcher.close();
						error.message += formatEvents();
						reject(error);
					});
			}
		}

		go();
	});

	return withTimeout(sequencePromise, 20_000, () => {
		throw new Error(`Test timed out.\nHandled events:\n${handledEvents.join('\n')}`);
	}).then(() => wait(100));
}

function getTimeDiffInMs(previous) {
	const [seconds, nanoseconds] = hrtime(previous);
	return seconds * 1e3 + nanoseconds / 1e6;
}

function assertRunsDoNotOverlapAndAreNotEmpty(eventCodes) {
	let isInsideRun = false;
	let isInsideBundle = false;
	for (const code of eventCodes) {
		if (code === 'START') {
			assert.ok(!isInsideRun, `runs must not overlap: ${eventCodes.join(' ')}`);
			isInsideRun = true;
			isInsideBundle = false;
		} else if (code === 'BUNDLE_START') {
			isInsideBundle = true;
		} else if (code === 'END') {
			assert.ok(isInsideBundle, `an empty run was started: ${eventCodes.join(' ')}`);
			isInsideRun = false;
		}
	}
}
