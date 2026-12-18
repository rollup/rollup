const path = require('node:path');
const ID_MAIN = path.join(__dirname, 'main.js');
const ID_READER = path.join(__dirname, 'reader.js');

module.exports = defineTest({
	description: 'preserves initialization of default expressions accessed via namespaces in cycles',
	options: {
		output: { generatedCode: { constBindings: true } }
	},
	warnings: [
		{
			code: 'CIRCULAR_DEPENDENCY',
			ids: [ID_MAIN, ID_READER, ID_MAIN],
			message: 'Circular dependency: main.js -> reader.js -> main.js'
		}
	]
});
