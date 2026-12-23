function throws() {
	throw new Error('boom');
}

assert.throws(throws, /boom/);

function conditionalThrow(shouldThrow) {
	if (shouldThrow) throw new Error('conditional boom');
}

assert.throws(() => conditionalThrow(true), /conditional boom/);
assert.strictEqual(conditionalThrow(false), undefined);

function returnAfterInfiniteLoop(value) {
	for (;;) {
		if (value) break;
		return true;
	}
}

globalThis.truthy = true;
let result = false;
if (returnAfterInfiniteLoop(globalThis.truthy)) {
	result = true;
}
assert.strictEqual(result, false);

function returnInsideWhile(value) {
	while (value) return 1;
}

result = false;
if (returnInsideWhile(globalThis.falsy)) {
	result = true;
}
assert.strictEqual(result, false);
