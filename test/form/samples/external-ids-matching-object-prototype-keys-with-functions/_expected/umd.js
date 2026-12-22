(function (global, factory) {
	typeof exports === 'object' && typeof module !== 'undefined' ? factory(require('paths/constructor.js'), require('paths/toString.js'), require('paths/hasOwnProperty.js'), require('paths/__proto__.js')) :
	typeof define === 'function' && define.amd ? define(['paths/constructor.js', 'paths/toString.js', 'paths/hasOwnProperty.js', 'paths/__proto__.js'], factory) :
	(global = typeof globalThis !== 'undefined' ? globalThis : global || self, factory(global.globals_constructor, global.globals_toString, global.globals_hasOwnProperty, global.globals___proto__));
})(this, (function (constructorValue, toStringValue, hasOwnPropertyValue, protoValue) { 'use strict';

	console.log(constructorValue, toStringValue, hasOwnPropertyValue, protoValue);

}));
