const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const outputDirectory = path.join(__dirname, '_actual');

module.exports = defineTest({
	description: 'maps a preserved entry that only re-exports through an intermediate module',
	formats: ['amd', 'cjs', 'es', 'system'],
	options: {
		external: ['external'],
		output: { dir: outputDirectory, file: undefined, preserveModules: true },
		plugins: {
			name: 'add-entries',
			buildStart() {
				this.emitFile({ fileName: 'virtual.js', id: '\0virtual', type: 'chunk' });
			},
			resolveId(id) {
				if (id === '\0virtual') return id;
			},
			load(id) {
				if (id === '\0virtual') return "export { value } from 'external';";
			}
		}
	},
	test() {
		function readMap(fileName) {
			return JSON.parse(readFileSync(path.join(outputDirectory, fileName + '.map'), 'utf8'));
		}

		const code = readFileSync(path.join(outputDirectory, 'main.js'), 'utf8');
		assert.match(code, /['"]\.\/deep(?:\.js)?['"]/);
		assert.deepEqual(readMap('main.js').sources, ['../main.js']);
		assert.deepEqual(readMap('virtual.js').sources, []);
	}
});
