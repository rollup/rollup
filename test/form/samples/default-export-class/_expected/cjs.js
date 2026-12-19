'use strict';

const main = { default: class {
	constructor() {
		console.log('class');
	}
} }.default;

module.exports = main;
