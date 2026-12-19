import { resolve } from 'node:path';

export default {
	plugins: [
		{
			name: 'watch-file',
			buildStart() {
				this.addWatchFile(resolve('watched.txt'));
			}
		}
	]
};
