System.register([], (function (exports) {
	'use strict';
	return {
		execute: (function () {

			const second = exports("s", 1);

			const shared = exports("a", second + 'shared');

			const main1 = exports("m", 1);

			const main2 = exports("b", 2);

			const main3 = exports("c", 3);

		})
	};
}));
