(function (factory) {
	typeof define === 'function' && define.amd ? define(factory) :
	factory();
})((function () { 'use strict';

	const someClass = { default: class {} }.default;

	function someFunction (text = '/') {}

	console.log(someClass, someFunction);

}));
