const assert = require('node:assert/strict');

const expectedIds = ['reset', 'node:path', 'theme', 'main', 'unused'];

module.exports = defineTest({
	description: 'lists module ids in execution order after analysing the graph',
	options: {
		input: 'main',
		external: ['node:path'],
		plugins: [
			{
				name: 'test',
				async buildStart() {
					const ids = this.getModuleIds();
					await this.load({ id: 'theme' });
					await this.load({ id: 'unused' });
					assert.deepEqual([...ids], ['theme', 'unused']);
				},
				resolveId(id) {
					return id;
				},
				load(id) {
					return id === 'main' ? "import 'reset'; import 'node:path'; import 'theme';" : '';
				},
				async buildEnd() {
					assert.deepEqual([...this.getModuleIds()], expectedIds);
					await this.load({ id: 'late' });
				},
				generateBundle() {
					assert.deepEqual([...this.getModuleIds()], [...expectedIds, 'late']);
				}
			}
		],
		output: {
			manualChunks(id, { getModuleIds }) {
				assert.deepEqual([...getModuleIds()], [...expectedIds, 'late']);
			}
		}
	}
});
