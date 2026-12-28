let value = 1;

function getValue(flag) {
	if (flag) return value;
	return value;
}

value = 2;
const result = /* @__PURE__ */ getValue(true);
assert.strictEqual(result, 2);
