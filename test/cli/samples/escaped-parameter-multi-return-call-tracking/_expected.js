'use strict';

const condition = globalThis.condition;

function level0(callback) {
	if (condition) return level1(callback);
	return level1(callback);
}

function level1(callback) {
	if (condition) return level2(callback);
	return level2(callback);
}

function level2(callback) {
	if (condition) return level3(callback);
	return level3(callback);
}

function level3(callback) {
	if (condition) return level4(callback);
	return level4(callback);
}

function level4(callback) {
	if (condition) return level5(callback);
	return level5(callback);
}

function level5(callback) {
	if (condition) return level6(callback);
	return level6(callback);
}

function level6(callback) {
	if (condition) return level7(callback);
	return level7(callback);
}

function level7(callback) {
	if (condition) return level8(callback);
	return level8(callback);
}

function level8(callback) {
	if (condition) return level9(callback);
	return level9(callback);
}

function level9(callback) {
	if (condition) return level10(callback);
	return level10(callback);
}

function level10(callback) {
	if (condition) return level11(callback);
	return level11(callback);
}

function level11(callback) {
	if (condition) return level12(callback);
	return level12(callback);
}

function level12(callback) {
	if (condition) return level13(callback);
	return level13(callback);
}

function level13(callback) {
	if (condition) return level14(callback);
	return level14(callback);
}

function level14(callback) {
	if (condition) return level15(callback);
	return level15(callback);
}

function level15(callback) {
	if (condition) return level16(callback);
	return level16(callback);
}

function level16(callback) {
	if (condition) return level17(callback);
	return level17(callback);
}

function level17(callback) {
	if (condition) return level18(callback);
	return level18(callback);
}

function level18(callback) {
	if (condition) return leaf(callback);
	return leaf(callback);
}

function leaf(callback) {
	if (condition) return callback;
	return callback;
}

if (level0(() => true)()) console.log('retained');
