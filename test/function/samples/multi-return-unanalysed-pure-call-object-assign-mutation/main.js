globalThis.pureCallResult = 'not run';

function isReady(state) {
	Object.assign(state, { ready: true });
	return state.ready;
}

if (/* @__PURE__ */ isReady({ ready: false })) {
	globalThis.pureCallResult = 'must run';
}

assert.strictEqual(globalThis.pureCallResult, 'must run');
