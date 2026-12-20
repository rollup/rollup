(function (global, factory) {
	typeof exports === 'object' && typeof module !== 'undefined' ? factory(require('constructor'), require('toString'), require('hasOwnProperty'), require('__proto__')) :
	typeof define === 'function' && define.amd ? define(['constructor', 'toString', 'hasOwnProperty', '__proto__'], factory) :
	(global = typeof globalThis !== 'undefined' ? globalThis : global || self, factory(global.constructorValue, global.toStringValue, global.hasOwnPropertyValue, global.protoValue));
})(this, (function (constructorValue, toStringValue, hasOwnPropertyValue, protoValue) { 'use strict';

	console.log(constructorValue, toStringValue, hasOwnPropertyValue, protoValue);

}));
