const path = require('node:path');

module.exports = defineTest({
	description: 'merges multiple JSX spread attributes into one props object in classic mode',
	options: {
		jsx: {
			factory: 'h',
			importSource: path.join(__dirname, 'h.js'),
			mode: 'classic'
		}
	}
});
