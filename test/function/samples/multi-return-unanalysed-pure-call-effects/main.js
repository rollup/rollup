globalThis.sideEffects = 0;

function make(x) {
	x = 1;
	if (x) {
		return () => {
			if (x) globalThis.sideEffects++;
		};
	}
	return () => {};
}

const callback = /* @__PURE__ */ make(0);
callback();

assert.strictEqual(globalThis.sideEffects, 1);

globalThis.singleSideEffects = 0;

function makeSingle(x) {
	x = 1;
	return () => {
		if (x) globalThis.singleSideEffects++;
	};
}

const singleCallback = /* @__PURE__ */ makeSingle(0);
singleCallback();

assert.strictEqual(globalThis.singleSideEffects, 1);
