globalThis.pureCallResult = 'not run';

const state = { ready: false };

function mutate(target) {
	target.ready = true;
}

function isReady() {
	mutate(state);
	return state.ready;
}

if (/* @__PURE__ */ isReady()) {
	globalThis.pureCallResult = 'must run';
}

assert.strictEqual(globalThis.pureCallResult, 'must run');
