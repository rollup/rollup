globalThis.firstAccessorCalls = 0;
globalThis.secondAccessorCalls = 0;

function getKey() {
	return Symbol.missingKey;
}

const object = {
	get undefined() {
		globalThis.firstAccessorCalls++;
		return 'first';
	},
	get [getKey()]() {
		globalThis.secondAccessorCalls++;
		return 'second';
	}
};

assert.strictEqual(object.undefined, 'second');
assert.strictEqual(globalThis.firstAccessorCalls, 0);
assert.strictEqual(globalThis.secondAccessorCalls, 1);
