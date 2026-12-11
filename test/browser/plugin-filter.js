require('./browserEnvironment.js');
const assert = require('node:assert');
const { rollup } = require('../../browser/dist/rollup.browser.js');
const { loader } = require('../testHelpers.js');

describe('plugin hook filters in the browser build', () => {
	it('matches patterns when there is no global process', async () => {
		const matchedIds = [];
		const matchedRelativeIds = [];
		const processDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'process');
		let bundle;
		delete globalThis.process;
		try {
			bundle = await rollup({
				input: '/src/main.js',
				plugins: [
					loader({ '/src/main.js': 'export default 42;' }),
					{
						name: 'collect-matched-ids',
						transform: {
							filter: { id: '**/*.js' },
							handler(code, id) {
								matchedIds.push(id);
							}
						}
					},
					{
						name: 'collect-matched-relative-ids',
						transform: {
							filter: { id: 'src/*.js' },
							handler(code, id) {
								matchedRelativeIds.push(id);
							}
						}
					}
				]
			});
		} finally {
			Object.defineProperty(globalThis, 'process', processDescriptor);
		}
		await bundle.close();
		assert.deepStrictEqual(matchedIds, ['/src/main.js']);
		assert.deepStrictEqual(matchedRelativeIds, ['/src/main.js']);
	});

	it('does not exclude nested files with patterns that resolve to the browser root', async () => {
		const transformedIds = [];
		const bundle = await rollup({
			input: '/src/main.js',
			plugins: [
				loader({ '/src/main.js': 'export default 42;' }),
				{
					name: 'collect-transformed-ids',
					transform: {
						filter: { id: { exclude: ['.', '..'] } },
						handler(code, id) {
							transformedIds.push(id);
						}
					}
				}
			]
		});
		await bundle.close();
		assert.deepStrictEqual(transformedIds, ['/src/main.js']);
	});
});
