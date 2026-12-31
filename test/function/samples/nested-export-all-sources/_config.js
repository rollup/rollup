const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = defineTest({
	description: 'finds exports in nested, circular, external and synthetic "export *" sources',
	options: {
		external: ['external'],
		plugins: [
			{
				name: 'test-plugin',
				transform(code, id) {
					if (path.basename(id) === 'synthetic.js') {
						return { code, syntheticNamedExports: true };
					}
				}
			}
		]
	},
	context: {
		require(id) {
			assert.equal(id, 'external');
			return { fromExternal: 'external' };
		}
	},
	warnings: [
		{
			code: 'CIRCULAR_DEPENDENCY',
			ids: [
				path.join(__dirname, 'cycle1.js'),
				path.join(__dirname, 'cycle2.js'),
				path.join(__dirname, 'cycle1.js')
			],
			message: 'Circular dependency: cycle1.js -> cycle2.js -> cycle1.js'
		}
	]
});
