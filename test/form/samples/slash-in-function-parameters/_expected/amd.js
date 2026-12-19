define((function () { 'use strict';

	const someClass = { default: class {} }.default;

	function someFunction (text = '/') {}

	console.log(someClass, someFunction);

}));
