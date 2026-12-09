import * as fn from './function.js';
import * as Class from './class.js';
import * as expression from './expression.js';
import * as unchanged from './unchanged.js';
import * as reexport from './reexport.js';

const originalFunction = fn.default;
const originalClass = Class.default;
const originalExpression = expression.default;
const originalUnchanged = unchanged.default;

function checkNamespaces(expectedFunction, expectedClass) {
	assert.deepStrictEqual({ ...fn }, { default: expectedFunction });
	assert.deepStrictEqual({ ...Class }, { default: expectedClass, replace: Class.replace });
	assert.deepStrictEqual({ ...expression }, { default: originalExpression });
	assert.deepStrictEqual({ ...unchanged }, { default: originalUnchanged });
	assert.deepStrictEqual({ ...reexport }, {
		fn: expectedFunction,
		Class: expectedClass,
		expression: originalExpression,
		unchanged: originalUnchanged
	});
}

checkNamespaces(originalFunction, originalClass);

function replacement() {}
class Replacement {}
originalFunction(replacement);
Class.replace(Replacement);
originalExpression(replacement);
checkNamespaces(replacement, Replacement);

originalFunction('updated function');
Class.replace('updated class');
originalExpression('updated expression');
checkNamespaces('updated function', 'updated class');
