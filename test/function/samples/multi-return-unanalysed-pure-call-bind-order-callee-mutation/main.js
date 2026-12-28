globalThis.pureCallResult = 'not run';

const obj = { ok: false };
let flip = () => {};

function readState() {
	flip();
	return obj.ok;
}

flip = () => {
	obj.ok = true;
};

if (/* @__PURE__ */ readState()) {
	globalThis.pureCallResult = 'must run';
}

assert.strictEqual(globalThis.pureCallResult, 'must run');
