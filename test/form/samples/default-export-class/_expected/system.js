System.register('bundle', [], (function (exports) {
	'use strict';
	return {
		execute: (function () {

			const main = { default: class {
				constructor() {
					console.log('class');
				}
			} }.default; exports("default", main);

		})
	};
}));
