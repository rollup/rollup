const path = require('node:path');

module.exports = defineTest({
	description: 'keeps a lone surrogate from a character reference in JSX text',
	options: {
		jsx: {
			factory: 'h',
			importSource: path.join(__dirname, 'h.js'),
			mode: 'classic'
		}
	}
});
