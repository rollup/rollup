(function (global, factory) {
	typeof exports === 'object' && typeof module !== 'undefined' ? factory(exports) :
	typeof define === 'function' && define.amd ? define(['exports'], factory) :
	(global = typeof globalThis !== 'undefined' ? globalThis : global || self, factory(global.bundle = {}));
})(this, (function (exports) { 'use strict';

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

}));
