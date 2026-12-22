var bundle = (function (exports) {
	'use strict';

	function foo () {}
	foo = 1;

	class bar {}
	bar = 1;

	Object.defineProperty(exports, "bar", {
		configurable: true,
		enumerable: true,
		get: function () { return bar; }
	});
	Object.defineProperty(exports, "foo", {
		configurable: true,
		enumerable: true,
		get: function () { return foo; }
	});

	return exports;

})({});
