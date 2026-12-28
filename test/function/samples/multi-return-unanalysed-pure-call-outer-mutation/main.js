globalThis.pureCallResult = 'not run';

let flag = false;

function readFlag() {
	flag = true;
	return flag;
}

if (/* @__PURE__ */ readFlag()) {
	globalThis.pureCallResult = 'must run';
}

assert.strictEqual(globalThis.pureCallResult, 'must run');
