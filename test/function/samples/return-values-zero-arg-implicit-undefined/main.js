globalThis.zeroArgCount = 0;

function act(value) {
	if (value) {
		globalThis.zeroArgCount++;
	}
}

function pick() {
	if (globalThis.unknownFlag) return act;
	return act;
}

act(true);
pick()();

assert.strictEqual(globalThis.zeroArgCount, 1);
