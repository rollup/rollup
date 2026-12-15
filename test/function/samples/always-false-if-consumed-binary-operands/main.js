const effects = [];

function record(value) {
	effects.push(value);
}

class Matcher {
	static [Symbol.hasInstance](value) {
		record(value);
		return false;
	}
}

const proxy = new Proxy({}, {
	has(target, key) {
		record(key);
		return false;
	}
});

if ((record('instanceof'), 'operand') instanceof Matcher && false) assert.fail();
if ((record('in'), 'property') in proxy && false) assert.fail();

assert.deepStrictEqual(effects, ['instanceof', 'operand', 'in', 'property']);
