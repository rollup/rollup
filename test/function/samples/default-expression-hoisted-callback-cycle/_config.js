const path = require('node:path');

const ID_MAIN = path.join(__dirname, 'main.js');
const ID_B = path.join(__dirname, 'b.js');

module.exports = defineTest({
	description: 'preserves default expression initialization when called back from a later module',
	options: {
		output: { generatedCode: { constBindings: true } }
	},
	warnings: [
		{
			code: 'CIRCULAR_DEPENDENCY',
			ids: [ID_MAIN, ID_B, ID_MAIN],
			message: 'Circular dependency: main.js -> b.js -> main.js'
		}
	]
});
