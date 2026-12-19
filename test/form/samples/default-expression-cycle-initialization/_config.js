const path = require('node:path');
const ID_MAIN = path.join(__dirname, 'main.js');
const ID_IMPORTER = path.join(__dirname, 'importer.js');

module.exports = defineTest({
	description: 'preserves the placement of default export initialization in cycles',
	options: {
		output: { generatedCode: { constBindings: true } }
	},
	expectedWarnings: ['CIRCULAR_DEPENDENCY'],
	logs: [
		{
			code: 'CIRCULAR_DEPENDENCY',
			ids: [ID_MAIN, ID_IMPORTER, ID_MAIN],
			level: 'warn',
			message: 'Circular dependency: main.js -> importer.js -> main.js'
		}
	]
});
