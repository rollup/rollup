const { definePlugin } = require('../../../../dist/rollup');

const replaceAnswer = definePlugin(({ answer }) => ({
	name: 'replace-answer',
	transform: code => code.replace('ANSWER', answer)
}));

module.exports = {
	input: 'main.js',
	output: {
		format: 'cjs'
	},
	plugins: [replaceAnswer({ answer: 42 })]
};
