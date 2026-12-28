globalThis.signedZeroFlag = false;
globalThis.result = 'not run';

function getZero() {
	if (globalThis.signedZeroFlag) return -0;
	return 0;
}

if (1 / getZero() === Infinity) {
	globalThis.result = 'positive infinity';
} else {
	globalThis.result = 'negative infinity';
}

assert.strictEqual(globalThis.result, 'positive infinity');

globalThis.signedZeroFlag = true;
globalThis.result = 'not run';

if (1 / getZero() === -Infinity) {
	globalThis.result = 'negative infinity';
} else {
	globalThis.result = 'positive infinity';
}

assert.strictEqual(globalThis.result, 'negative infinity');
