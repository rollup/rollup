globalThis.unknownWellKnownFlag = true;
globalThis.result = 'not run';

function pick() {
	if (globalThis.unknownWellKnownFlag) return Symbol.noSuchProperty;
	return true;
}

if (pick()) {
	globalThis.result = 'truthy';
} else {
	globalThis.result = 'falsy';
}

assert.strictEqual(globalThis.result, 'falsy');
