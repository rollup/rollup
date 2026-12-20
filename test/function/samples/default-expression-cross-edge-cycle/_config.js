const path = require('node:path');

const ID_MAIN = path.join(__dirname, 'main.js');
const ID_A = path.join(__dirname, 'a.js');
const ID_B = path.join(__dirname, 'b.js');

module.exports = defineTest({
	description: 'preserves default expression initialization in cycles with cross edges',
	options: {
		output: { generatedCode: { constBindings: true } }
	},
	warnings: [
		{
			code: 'CIRCULAR_DEPENDENCY',
			ids: [ID_MAIN, ID_A, ID_B, ID_MAIN],
			message: 'Circular dependency: main.js -> a.js -> b.js -> main.js'
		}
	]
});
