System.register([], (function (exports, module) {
	'use strict';
	return {
		execute: (function () {

			exports("p", preload);

			function preload(callback) {
				return callback();
			}

			const load = () => module.import('./generated-entry.js'); exports("l", load);

		})
	};
}));
