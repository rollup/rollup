const path = require('node:path');
const ID_MAIN = path.join(__dirname, 'main.js');
const ID_VERSION = path.join(__dirname, 'version.js');

module.exports = defineTest({
	description: 'handles a module in a cycle that imports a reexport from itself',
	warnings: [
		{
			code: 'CIRCULAR_DEPENDENCY',
			ids: [ID_MAIN, ID_MAIN],
			message: 'Circular dependency: main.js -> main.js'
		},
		{
			code: 'CIRCULAR_DEPENDENCY',
			ids: [ID_MAIN, ID_VERSION, ID_MAIN],
			message: 'Circular dependency: main.js -> version.js -> main.js'
		}
	]
});
