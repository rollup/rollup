async function returnsTruthyValue() {
	if (globalThis.unknownCondition) return 0;
	return null;
}

let asyncReached = false;
if (returnsTruthyValue()) {
	asyncReached = true;
}
assert.strictEqual(asyncReached, true);

const asyncArrow = async flag => {
	if (flag) return false;
	return true;
};

let arrowReached = false;
if (asyncArrow(globalThis.unknownCondition)) {
	arrowReached = true;
}
assert.strictEqual(arrowReached, true);
