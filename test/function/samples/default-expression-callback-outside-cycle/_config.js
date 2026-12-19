const path = require('node:path');

const ID_L = path.join(__dirname, 'l.js');
const ID_E = path.join(__dirname, 'e.js');

module.exports = defineTest({
	description:
		'preserves default expression initialization when a cyclic module reads a default from outside the cycle',
	options: {
		output: { generatedCode: { constBindings: true } }
	},
	warnings: [
		{
			code: 'CIRCULAR_DEPENDENCY',
			ids: [ID_L, ID_E, ID_L],
			message: 'Circular dependency: l.js -> e.js -> l.js'
		}
	]
});
