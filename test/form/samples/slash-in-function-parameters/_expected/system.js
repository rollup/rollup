System.register([], (function () {
	'use strict';
	return {
		execute: (function () {

			const someClass = { default: class {} }.default;

			function someFunction (text = '/') {}

			console.log(someClass, someFunction);

		})
	};
}));
