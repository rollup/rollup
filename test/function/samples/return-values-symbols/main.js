const sharedSymbol = Symbol('shared');

function returnsSharedSymbol(flag) {
	if (flag) return sharedSymbol;
	return sharedSymbol;
}

assert.strictEqual(returnsSharedSymbol(true), sharedSymbol);
let sharedTruthy = false;
if (returnsSharedSymbol(false)) {
	sharedTruthy = true;
}
assert.strictEqual(sharedTruthy, true);

function returnsWellKnownSymbol(flag) {
	if (flag) return Symbol.iterator;
	return Symbol.asyncIterator;
}

assert.ok(returnsWellKnownSymbol(true));
assert.ok(returnsWellKnownSymbol(false));
let wellKnownTruthy = false;
if (returnsWellKnownSymbol(globalThis.unknownCondition)) {
	wellKnownTruthy = true;
}
assert.strictEqual(wellKnownTruthy, true);
