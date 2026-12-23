'use strict';

const condition = globalThis.condition;

function first() {
	if (condition) return second();
	return second();
}

function second() {
	if (condition) return third();
	return third();
}

function third() {
	if (condition) return first();
	return first();
}

if (first()()()()()()()()()()()()()) console.log('retained');
