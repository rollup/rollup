globalThis.pureCallResult = 'not run';

function makeState(state) {
	state.flag = true;
	return state.flag;
}

if (/* @__PURE__ */ makeState({ flag: false })) {
	globalThis.pureCallResult = 'must run';
}

assert.strictEqual(globalThis.pureCallResult, 'must run');
