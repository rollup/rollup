const effects = [];
const key = {
	toString() {
		effects.push('key');
		return 'method';
	}
};

class ComputedMethodKey {
	[key]() {}
}

const objectWithComputedKey = { [key]: 1 };

const { [key]: destructured } = { method: 1 };

assert.deepStrictEqual(effects, ['key', 'key', 'key']);
assert.strictEqual(destructured, 1);
