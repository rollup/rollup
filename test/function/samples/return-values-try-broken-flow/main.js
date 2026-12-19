function returnsFromTryWithBranch(flag) {
	try {
		if (flag) return false;
		return true;
	} catch {
		return false;
	}
}

assert.strictEqual(returnsFromTryWithBranch(true), false);
assert.strictEqual(returnsFromTryWithBranch(false), true);

function returnsFromTryCatchFinally(flag) {
	try {
		if (flag) return 'try';
	} catch {
		return 'catch';
	} finally {
		if (!flag) return 'finally';
	}
	return 'end';
}

assert.strictEqual(returnsFromTryCatchFinally(true), 'try');
assert.strictEqual(returnsFromTryCatchFinally(false), 'finally');
