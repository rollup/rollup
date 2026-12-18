const path = require('node:path');

const ID_B = path.join(__dirname, 'b.js');
const ID_C = path.join(__dirname, 'c.js');

module.exports = defineTest({
	description:
		'preserves const initialization when called before declaration in the first cycle module',
	warnings: [
		{
			code: 'CIRCULAR_DEPENDENCY',
			ids: [ID_C, ID_B, ID_C],
			message: 'Circular dependency: c.js -> b.js -> c.js'
		}
	]
});
