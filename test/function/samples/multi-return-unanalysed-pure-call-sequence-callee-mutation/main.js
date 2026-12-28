globalThis.pureCallResult = 'not run';

const state = { ready: false };

function flip() {
	state.ready = !state.ready;
}

function ready() {
	(0, flip)();
	try {
		return state.ready;
	} finally {
		(0, flip)();
	}
}

if (/* @__PURE__ */ ready()) {
	globalThis.pureCallResult = 'must run';
}

assert.strictEqual(globalThis.pureCallResult, 'must run');
