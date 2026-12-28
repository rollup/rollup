let finalizerRuns = 0;

function returnsFromFinally() {
	try {
		return true;
	} finally {
		finalizerRuns++;
		return false;
	}
}

assert.strictEqual(returnsFromFinally(), false);
assert.strictEqual(finalizerRuns, 1);

function returnsAfterTry(flag) {
	try {
		if (flag) return false;
	} finally {
		finalizerRuns++;
	}
	return true;
}

assert.strictEqual(returnsAfterTry(true), false);
assert.strictEqual(returnsAfterTry(false), true);
assert.strictEqual(finalizerRuns, 3);

globalThis.parseResult = 'not run';

function parsesOrFallsBack(input) {
	try {
		JSON.parse(input);
		return 'ok';
	} catch {}
	return 'fallback';
}

if (parsesOrFallsBack('{') === 'fallback') {
	globalThis.parseResult = 'fallback';
} else {
	globalThis.parseResult = 'ok';
}

assert.strictEqual(globalThis.parseResult, 'fallback');
