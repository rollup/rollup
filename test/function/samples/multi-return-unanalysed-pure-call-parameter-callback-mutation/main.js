globalThis.pureCallResult = 'not run';

const state = { ready: false };

function flip() {
	state.ready = true;
}

function ready(callback) {
	callback();
	return state.ready;
}

if (/* @__PURE__ */ ready(flip)) {
	globalThis.pureCallResult = 'must run';
}

assert.strictEqual(globalThis.pureCallResult, 'must run');
