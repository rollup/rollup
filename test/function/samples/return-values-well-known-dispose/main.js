function pick(flag) {
	if (flag) return Symbol.dispose;
	return 1;
}

globalThis.unknownFlag = true;
let result = 'none';
if (pick(globalThis.unknownFlag)) {
	result = 'truthy';
} else {
	result = 'falsy';
}

assert.strictEqual(result, 'falsy');
