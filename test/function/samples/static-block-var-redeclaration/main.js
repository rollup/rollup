class Redeclared {
	static {
		var f = 1;
		function f() {}
		this.value = f;
	}
}

assert.strictEqual(Redeclared.value, 1);
