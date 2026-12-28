function returnsFromFinally() {
	try {
		return true;
	} finally {
		return false;
	}
}

assert.strictEqual(returnsFromFinally(), false);
let finallyResult = false;
if (returnsFromFinally()) {
	finallyResult = true;
}
assert.strictEqual(finallyResult, false);

let finallyRan = false;
function returnsFromTry(value) {
	try {
		return value;
	} finally {
		finallyRan = true;
	}
}

assert.strictEqual(returnsFromTry(true), true);
assert.strictEqual(finallyRan, true);
