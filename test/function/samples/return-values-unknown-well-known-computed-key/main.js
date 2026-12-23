globalThis.computedKeyResult = 'not run';
globalThis.computedKeyFlag = true;

function getKey() {
	if (globalThis.computedKeyFlag) return Symbol.missingKeyA;
	return Symbol.missingKeyB;
}

function getObject() {
	return { undefined: false, [getKey()]: true };
}

if (getObject().undefined) {
	globalThis.computedKeyResult = 'truthy';
} else {
	globalThis.computedKeyResult = 'falsy';
}

assert.strictEqual(globalThis.computedKeyResult, 'truthy');

const objectWithRealSymbolKey = { undefined: false, [Symbol.iterator]: true };
assert.strictEqual(objectWithRealSymbolKey.undefined, false);

globalThis.realSymbolResult = 'not run';
if (objectWithRealSymbolKey.undefined) {
	globalThis.realSymbolResult = 'truthy';
} else {
	globalThis.realSymbolResult = 'falsy';
}
assert.strictEqual(globalThis.realSymbolResult, 'falsy');
