System.register('bundle', [], (function (exports) {
	'use strict';
	return {
		execute: (function () {

			var modules = {
				foo: (unused, exports) => {
					console.log(exports.bar);
					eval('exports.bar = 1');
				}
			};
			var modules_default = exports("default", modules);

		})
	};
}));
