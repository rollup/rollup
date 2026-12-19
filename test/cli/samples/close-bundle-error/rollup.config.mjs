export default {
	input: 'main.js',
	plugins: [
		{
			name: 'primary',
			renderChunk() {
				this.error({ code: 'PRIMARY_FAILURE', message: 'Rendering failed' });
			}
		},
		{
			name: 'cleanup',
			closeBundle() {
				console.error('Bundle closed');
				throw new Error('Close bundle failed');
			}
		}
	],
	output: {
		dir: '_actual',
		format: 'es'
	}
};
