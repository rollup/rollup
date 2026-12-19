globalThis.setterOnlyResult = 'not run';
globalThis.setterOnlyFlag = true;

function pickObject(flag) {
	if (flag) {
		return {
			__proto__: { p: true },
			set p(value) {}
		};
	}
	return { p: true };
}

if (pickObject(globalThis.setterOnlyFlag).p) {
	globalThis.setterOnlyResult = 'truthy';
} else {
	globalThis.setterOnlyResult = 'falsy';
}

assert.strictEqual(globalThis.setterOnlyResult, 'falsy');

function pickMethod(flag) {
	if (flag) {
		return {
			__proto__: { m() {} },
			set m(value) {}
		};
	}
	return {
		__proto__: { m() {} },
		set m(value) {}
	};
}

assert.throws(() => pickMethod(globalThis.setterOnlyFlag).m(), TypeError);
