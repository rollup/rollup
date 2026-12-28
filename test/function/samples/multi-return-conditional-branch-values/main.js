globalThis.sideEffects = 0;

function withDeadTruthyReturn() {
	if (false) return () => 1;
	return () => {
		globalThis.sideEffects++;
		return 2;
	};
}

const deadTruthy = /* @__PURE__ */ withDeadTruthyReturn();
assert.strictEqual(deadTruthy(), 2);
assert.strictEqual(globalThis.sideEffects, 1);

function withDeadSideEffectReturn() {
	if (true) return () => 1;
	return () => {
		globalThis.sideEffects++;
		return 2;
	};
}

const deadSideEffect = /* @__PURE__ */ withDeadSideEffectReturn();
assert.strictEqual(deadSideEffect(), 1);
assert.strictEqual(globalThis.sideEffects, 1);

function returnsEmptyObjectConditionally() {
	if (false) return undefined;
	return {};
}

function readsPropertyFromObject() {
	returnsEmptyObjectConditionally().readKey;
}

assert.strictEqual(readsPropertyFromObject(), undefined);

function returnsUndefinedWhenTrue() {
	if (true) return undefined;
	return {};
}

function readsPropertyFromUndefined() {
	returnsUndefinedWhenTrue().readKey;
}

assert.throws(() => readsPropertyFromUndefined(), TypeError);
