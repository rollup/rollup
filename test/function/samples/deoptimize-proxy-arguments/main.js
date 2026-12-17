const withoutTraps = { mutated: false };
new Proxy(withoutTraps, {}).mutated = true;
assert.strictEqual(withoutTraps.mutated ? 'mutated' : 'unchanged', 'mutated', 'no traps');

const withGetTrap = { mutated: false };
new Proxy(withGetTrap, { get: (target, key) => target[key] }).mutated = true;
assert.strictEqual(withGetTrap.mutated ? 'mutated' : 'unchanged', 'mutated', 'get trap');

const withSetTrap = { mutated: false };
Object.defineProperty(new Proxy(withSetTrap, { set: () => true }), 'mutated', { value: true });
assert.strictEqual(withSetTrap.mutated ? 'mutated' : 'unchanged', 'mutated', 'set trap');

const nested = { inner: { mutated: false } };
new Proxy(nested, { set: () => true }).inner.mutated = true;
assert.strictEqual(nested.inner.mutated ? 'mutated' : 'unchanged', 'mutated', 'nested');

const afterSpread = { mutated: false };
new Proxy(...[], afterSpread, {}).mutated = true;
assert.strictEqual(afterSpread.mutated ? 'mutated' : 'unchanged', 'mutated', 'spread');

const handler = {
	mutated: false,
	set() {
		this.mutated = true;
		return true;
	}
};
new Proxy({}, handler).value = true;
assert.strictEqual(handler.mutated ? 'mutated' : 'unchanged', 'mutated', 'handler');

assert.throws(() => new Proxy());
