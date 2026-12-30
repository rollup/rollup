import { definePlugin } from '../../../../dist/es/rollup.js';

const replaceAnswer = definePlugin(({ answer }) => ({
	name: 'replace-answer',
	transform: code => code.replace('ANSWER', answer)
}));

export default {
	input: 'main.js',
	output: {
		format: 'cjs'
	},
	plugins: [replaceAnswer({ answer: 42 })]
};
