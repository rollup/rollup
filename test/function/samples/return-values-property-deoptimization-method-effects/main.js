globalThis.methodCalled = false;

function createTarget() {
	const target = { method() {} };
	target.method = () => {
		globalThis.methodCalled = true;
	};
	return target;
}

const target = /* @__PURE__ */ createTarget();
target.method();

assert.strictEqual(globalThis.methodCalled, true);
