define((function () { 'use strict';

	const main = { default: class {
		constructor() {
			console.log('class');
		}
	} }.default;

	return main;

}));
