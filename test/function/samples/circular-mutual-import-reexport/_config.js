const path = require('node:path');
const ID_MAIN = path.join(__dirname, 'main.js');
const ID_OTHER = path.join(__dirname, 'other.js');
const ID_VERSION = path.join(__dirname, 'version.js');

module.exports = defineTest({
	description: 'handles modules in a cycle that import the same reexport from each other',
	warnings: [
		{
			code: 'CIRCULAR_DEPENDENCY',
			ids: [ID_MAIN, ID_OTHER, ID_MAIN],
			message: 'Circular dependency: main.js -> other.js -> main.js'
		},
		{
			code: 'CIRCULAR_DEPENDENCY',
			ids: [ID_MAIN, ID_OTHER, ID_VERSION, ID_MAIN],
			message: 'Circular dependency: main.js -> other.js -> version.js -> main.js'
		}
	]
});
