globalThis.pureCallResult = 'not run';

function build() {
	const state = {
		ok: false,
		set() {
			this.ok = true;
		}
	};
	state.set();
	return state.ok;
}

if (/* @__PURE__ */ build()) {
	globalThis.pureCallResult = 'must run';
}

assert.strictEqual(globalThis.pureCallResult, 'must run');
