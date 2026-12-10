const assert = require('node:assert');
const { mkdir, mkdtemp, rm, writeFile } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const path = require('node:path');
const rollup = require('../../dist/rollup');

describe('plugin hook filter pattern resolution', () => {
	let testDirectory;
	let globCharacterDirectory;
	const originalCwd = process.cwd();

	before(async () => {
		testDirectory = await mkdtemp(path.join(tmpdir(), 'rollup-plugin-filter-'));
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

	async function transformedIdsIn(directory, { include, input = 'src/main.js' }) {
		process.chdir(directory);
		const transformedIds = [];
		const bundle = await rollup.rollup({
			input,
			plugins: [
				{
					name: 'collect-transformed-ids',
					transform: {
						filter: { id: include },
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
			await transformedIdsIn(globCharacterDirectory, { include: 'src/**/*.js' }),
			['src/main.js']
		);
	});

	it('skips dot segments and repeated separators in patterns', async () => {
		assert.deepStrictEqual(
			await transformedIdsIn(globCharacterDirectory, { include: './src/../src//*.js' }),
			['src/main.js']
		);
	});

	it('matches patterns that climb into a parent directory containing glob characters', async () => {
		assert.deepStrictEqual(
			await transformedIdsIn(path.join(globCharacterDirectory, 'src'), {
				include: '../src/*.js',
				input: 'main.js'
			}),
			['main.js']
		);
	});
});
