globalThis.pureCallResult = 'not run';

const state = { ready: false };

function enable() {
	state.ready = true;
}

const activate = enable;

function ready() {
	activate();
	return state.ready;
}

if (/* @__PURE__ */ ready()) {
	globalThis.pureCallResult = 'must run';
}

assert.strictEqual(globalThis.pureCallResult, 'must run');
