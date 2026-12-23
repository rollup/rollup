globalThis.pureCallResult = 'not run';

const state = { ready: false };

function isReady() {
	state.ready = true;
	return state.ready;
}

if (/* @__PURE__ */ isReady()) {
	globalThis.pureCallResult = 'must run';
}

assert.strictEqual(globalThis.pureCallResult, 'must run');
