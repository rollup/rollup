const path = require('node:path');

module.exports = defineTest({
	description: 'merges multiple JSX spread attributes into one props object in automatic mode',
	options: {
		jsx: {
			jsxImportSource: path.join(__dirname, 'jsx-runtime.js'),
			preset: 'react-jsx'
		}
	}
});
