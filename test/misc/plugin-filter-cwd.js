const assert = require('node:assert');
const { mkdir, mkdtemp, realpath, rm, writeFile } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const path = require('node:path');
const rollup = require('../../dist/rollup');

describe('plugin hook filter pattern resolution', () => {
	let testDirectory;
	let globCharacterDirectory;
	const originalCwd = process.cwd();

	before(async () => {
		testDirectory = await realpath(await mkdtemp(path.join(tmpdir(), 'rollup-plugin-filter-')));
		globCharacterDirectory = path.join(testDirectory, 'project (copy) [1]');
		await mkdir(path.join(globCharacterDirectory, 'src'), { recursive: true });
		await writeFile(path.join(globCharacterDirectory, 'src', 'main.js'), "import '../other.js';\n");
		await writeFile(path.join(globCharacterDirectory, 'other.js'), 'console.log(42);\n');
	});

	after(async () => {
		await rm(testDirectory, { recursive: true, force: true });
	});

	afterEach(() => {
		process.chdir(originalCwd);
	});

	async function transformedIdsIn(directory, { filter, input = 'src/main.js' }) {
		process.chdir(directory);
		const transformedIds = [];
		const bundle = await rollup.rollup({
			input,
			plugins: [
				{
					name: 'collect-transformed-ids',
					transform: {
						filter: { id: filter },
						handler(code, id) {
							transformedIds.push(path.relative(process.cwd(), id).split(path.sep).join('/'));
						}
					}
				}
			]
		});
		await bundle.close();
		return transformedIds;
	}

	it('matches relative patterns when the cwd contains glob characters', async () => {
		assert.deepStrictEqual(
			await transformedIdsIn(globCharacterDirectory, { filter: 'src/**/*.js' }),
			['src/main.js']
		);
	});

	it('skips dot segments and repeated separators in patterns', async () => {
		assert.deepStrictEqual(
			await transformedIdsIn(globCharacterDirectory, { filter: './src/../src//*.js' }),
			['src/main.js']
		);
	});

	it('matches patterns that climb into a parent directory containing glob characters', async () => {
		assert.deepStrictEqual(
			await transformedIdsIn(path.join(globCharacterDirectory, 'src'), {
				filter: '../src/*.js',
				input: 'main.js'
			}),
			['main.js']
		);
	});

	it('applies exclude patterns when the cwd contains glob characters', async () => {
		assert.deepStrictEqual(
			await transformedIdsIn(globCharacterDirectory, { filter: { exclude: 'src/**/*.js' } }),
			['other.js']
		);
	});

	it('keeps glob syntax in absolute patterns', async () => {
		assert.deepStrictEqual(
			await transformedIdsIn(globCharacterDirectory, { filter: `${testDirectory}/*/src/*.js` }),
			['src/main.js']
		);
	});

	it('matches patterns that climb out of and back into a cwd containing glob characters', async () => {
		assert.deepStrictEqual(
			await transformedIdsIn(path.join(globCharacterDirectory, 'src'), {
				filter: `../../${path.basename(globCharacterDirectory)}/src/*.js`,
				input: 'main.js'
			}),
			['main.js']
		);
	});

	it('keeps glob segments that are appended after climbing out of the cwd', async () => {
		assert.deepStrictEqual(
			await transformedIdsIn(path.join(globCharacterDirectory, 'src'), {
				filter: '../*.js',
				input: 'main.js'
			}),
			['../other.js']
		);
	});

	(process.platform === 'win32' ? it : it.skip)(
		'matches drive-relative patterns on the cwd drive',
		async () => {
			const drive = path.parse(globCharacterDirectory).root.slice(0, 2);
			assert.deepStrictEqual(
				await transformedIdsIn(globCharacterDirectory, { filter: `${drive}src/*.js` }),
				['src/main.js']
			);
		}
	);
});
