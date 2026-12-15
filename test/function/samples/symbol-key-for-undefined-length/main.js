const effects = [];

try {
	Symbol.keyFor(Symbol('a')).length;
} catch {
	effects.push('keyFor length');
}

try {
	Symbol()();
} catch {
	effects.push('symbol call');
}

assert.deepStrictEqual(effects, ['keyFor length', 'symbol call']);
