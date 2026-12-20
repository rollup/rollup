(function (global, factory) {
	typeof exports === 'object' && typeof module !== 'undefined' ? factory(require('constructor'), require('custom/to-string.js'), require('hasOwnProperty'), require('custom/proto.js')) :
	typeof define === 'function' && define.amd ? define(['constructor', 'custom/to-string.js', 'hasOwnProperty', 'custom/proto.js'], factory) :
	(global = typeof globalThis !== 'undefined' ? globalThis : global || self, factory(global.constructorValue, global.customToString, global.hasOwnPropertyValue, global.customProto));
})(this, (function (constructorValue, toStringValue, hasOwnPropertyValue, protoValue) { 'use strict';

	console.log(constructorValue, toStringValue, hasOwnPropertyValue, protoValue);

}));
