globalThis.pureCallResult = 'not run';

function assignsParameter(x) {
	x = 1;
	if (x) return x > 0;
	return x === 1;
}

if (/* @__PURE__ */ assignsParameter(0)) {
	globalThis.pureCallResult = 'must run';
}

assert.strictEqual(globalThis.pureCallResult, 'must run');
