const effects = [];

try {
	class ExtendsNumber extends 42 {}
} catch {
	effects.push('number super class');
}

try {
	class ExtendsSymbol extends Symbol('symbol') {}
} catch {
	effects.push('symbol super class');
}

const key = {
	toString() {
		effects.push('computed key');
		return 'method';
	}
};

class ComputedKey {
	[key]() {}
}

assert.deepStrictEqual(effects, [
	'number super class',
	'symbol super class',
	'computed key'
]);
