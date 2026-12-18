const path = require('node:path');

const ID_MAIN = path.join(__dirname, 'main.js');
const ID_IMPORTER = path.join(__dirname, 'importer.js');

module.exports = defineTest({
	description: 'preserves default expression initialization regardless of access order',
	options: {
		output: { generatedCode: { constBindings: true } }
	},
	warnings: [
		{
			code: 'CIRCULAR_DEPENDENCY',
			ids: [ID_MAIN, ID_IMPORTER, ID_MAIN],
			message: 'Circular dependency: main.js -> importer.js -> main.js'
		}
	]
});
