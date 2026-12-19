globalThis.effects = 0;

function maybeEffect(value) {
	if (value) {
		globalThis.effects++;
	}
}

function noop() {}

function pick() {
	if (globalThis.argumentDeoptFlag) return maybeEffect;
	return noop;
}

maybeEffect(false);
noop(false);
globalThis.argumentDeoptFlag = true;
pick()(true);

assert.strictEqual(globalThis.effects, 1);
