globalThis.propertyGetterCalled = false;

function install(target) {
	Object.defineProperty(target, 'x', {
		get() {
			globalThis.propertyGetterCalled = true;
		}
	});
	return target;
}

const result = /* @__PURE__ */ install({ x: 0 });
result.x;

assert.strictEqual(globalThis.propertyGetterCalled, true);
