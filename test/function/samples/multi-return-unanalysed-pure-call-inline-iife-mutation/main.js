globalThis.pureCallResult = 'not run';

const state = { ready: false };

function ready() {
	(() => {
		state.ready = true;
	})();
	return state.ready;
}

if (/* @__PURE__ */ ready()) {
	globalThis.pureCallResult = 'must run';
}

assert.strictEqual(globalThis.pureCallResult, 'must run');
