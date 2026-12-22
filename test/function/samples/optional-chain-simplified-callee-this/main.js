const object = {
	getThis() {
		return this;
	}
};

assert.strictEqual((true ? object?.getThis : null)(), undefined);
assert.strictEqual((false || object?.getThis)(), undefined);
assert.strictEqual((0, object?.getThis)(), undefined);
assert.strictEqual((0, object?.getThis)?.(), undefined);
assert.strictEqual((0, object?.getThis)``, undefined);
assert.strictEqual((object?.getThis)(), object);
