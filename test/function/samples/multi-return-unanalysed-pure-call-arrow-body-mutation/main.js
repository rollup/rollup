globalThis.pureCallResult = 'not run';

const check = x => (x = 1, x === 1);

if (/* @__PURE__ */ check(0)) {
	globalThis.pureCallResult = 'must run';
}

assert.strictEqual(globalThis.pureCallResult, 'must run');
