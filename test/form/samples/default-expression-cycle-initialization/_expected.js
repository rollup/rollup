assert.throws(() => value_default, ReferenceError);
assert.throws(() => {
	value_default();
}, ReferenceError);

function value() {
	return 42;
}

const value_default = value;

export { value_default as default };
