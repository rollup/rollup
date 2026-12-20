const assert = require('node:assert');
const { mkdir, mkdtemp, realpath, rm, writeFile } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const path = require('node:path');
const rollup = require('../../dist/rollup');

describe('plugin hook filter pattern resolution', () => {
	let testDirectory;
	let globCharacterDirectory;
	let globClassDirectory;
	const originalCwd = process.cwd();

	before(async () => {
		testDirectory = await realpath(await mkdtemp(path.join(tmpdir(), 'rollup-plugin-filter-')));
		globCharacterDirectory = path.join(testDirectory, 'project (copy) [1]');
		await mkdir(path.join(globCharacterDirectory, 'src'), { recursive: true });
		await writeFile(path.join(globCharacterDirectory, 'src', 'main.js'), "import '../other.js';\n");
		await writeFile(path.join(globCharacterDirectory, 'other.js'), 'console.log(42);\n');

		globClassDirectory = path.join(testDirectory, 'project[12]');
		await mkdir(path.join(globClassDirectory, 'src'), { recursive: true });
		await mkdir(path.join(testDirectory, 'project1'));
		await writeFile(
			path.join(globClassDirectory, 'src', 'main.js'),
			"import '../../project1/other.js';\n"
		);
		await writeFile(path.join(testDirectory, 'project1', 'other.js'), 'console.log(43);\n');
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

	it('treats a pattern segment that spells the cwd name as glob syntax', async () => {
		assert.deepStrictEqual(
			await transformedIdsIn(globClassDirectory, { filter: '../project[12]/*.js' }),
			['../project1/other.js']
		);
	});

	it('keeps glob syntax in segments that survive a later parent directory segment', async () => {
		assert.deepStrictEqual(
			await transformedIdsIn(globCharacterDirectory, { filter: 's?c/nested/../*.js' }),
			['src/main.js']
		);
	});

	it('keeps glob segments appended after climbing out of the cwd', async () => {
		assert.deepStrictEqual(
			await transformedIdsIn(path.join(globCharacterDirectory, 'src'), {
				filter: '../*.js',
				input: 'main.js'
			}),
			['../other.js']
		);
	});

	(process.platform === 'win32' ? it.skip : it)(
		'climbs out of a cwd whose directory name contains a backslash',
		async () => {
			const backslashDirectory = path.join(testDirectory, 'project\\copy');
			await mkdir(backslashDirectory, { recursive: true });
			await writeFile(path.join(testDirectory, 'parent.js'), 'console.log(44);\n');
			assert.deepStrictEqual(
				await transformedIdsIn(backslashDirectory, { filter: '../*.js', input: '../parent.js' }),
				['../parent.js']
			);
		}
	);

	(process.platform === 'win32' ? it : it.skip)(
		'matches drive-relative ./ patterns written with a different drive-letter case',
		async () => {
			const driveLetter = path.parse(globCharacterDirectory).root.slice(0, 2);
			const swappedCaseDrive =
				driveLetter === driveLetter.toLowerCase()
					? driveLetter.toUpperCase()
					: driveLetter.toLowerCase();
			assert.deepStrictEqual(
				await transformedIdsIn(globCharacterDirectory, {
					filter: `${swappedCaseDrive}./src/*.js`,
					input: path.join(
						`${swappedCaseDrive}${globCharacterDirectory.slice(2)}`,
						'src',
						'main.js'
					)
				}),
				['src/main.js']
			);
		}
	);
});
