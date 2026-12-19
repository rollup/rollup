globalThis.pureCallResult = 'not run';

const state = { ready: true };

function clear() {
	delete state.ready;
	return state.ready;
}

if (/* @__PURE__ */ clear()) {
	globalThis.pureCallResult = 'wrong';
} else {
	globalThis.pureCallResult = 'must run';
}

assert.strictEqual(globalThis.pureCallResult, 'must run');
