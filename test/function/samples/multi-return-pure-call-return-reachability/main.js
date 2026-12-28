globalThis.result = '';

const pick = globalThis.flag ? () => false : () => {
	return true;
};

if (/* @__PURE__ */ pick()) {
	globalThis.result = 'truthy';
} else {
	globalThis.result = 'falsy';
}

assert.strictEqual(globalThis.result, 'truthy');
