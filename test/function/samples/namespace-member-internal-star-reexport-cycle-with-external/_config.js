const path = require('node:path');
const ID_A = path.join(__dirname, 'a.js');
const ID_B = path.join(__dirname, 'b.js');

module.exports = defineTest({
	description:
		'folds an internal star reexport reached through a cycle when an external star is present',
	options: {
		external: ['external']
	},
	context: {
		require() {
			return {};
		}
	},
	warnings: [
		{
			code: 'CIRCULAR_DEPENDENCY',
			ids: [ID_A, ID_B, ID_A],
			message: 'Circular dependency: a.js -> b.js -> a.js'
		}
	]
});
