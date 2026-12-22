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

function returnsClass() {
	return class {};
}

class ExtendsNewReturningClass extends new returnsClass() {}

assert.strictEqual(typeof ExtendsNewReturningClass, 'function');

let computedKeyMutated = false;
const mutatingKey = {
	toString() {
		computedKeyMutated = true;
		return 'method';
	}
};

class ComputedMutatingKey {
	[mutatingKey]() {}
}

assert.strictEqual(computedKeyMutated, true);


const destructuringKey = {
	toString() {
		effects.push('destructuring key');
		return 'value';
	}
};

const { [destructuringKey]: destructuredValue } = { value: 1 };

assert.strictEqual(destructuredValue, 1);

function extendsParameter(Base) {
	try {
		class ExtendsParameter extends Base {}
	} catch {
		effects.push('parameter super class');
	}
	return 1;
}

assert.strictEqual(extendsParameter(42), 1);

function extendsConditionalParameter(flag) {
	try {
		class ExtendsConditionalParameter extends (flag ? 42 : 'text') {}
	} catch {
		effects.push('conditional parameter super class');
	}
	return 1;
}

assert.strictEqual(extendsConditionalParameter(true), 1);

try {
	class ExtendsParseInt extends parseInt {}
} catch {
	effects.push('parseInt super class');
}

try {
	class ExtendsSymbolKeyFor extends Symbol.keyFor(Symbol.for('symbol')) {}
} catch {
	effects.push('Symbol.keyFor super class');
}

function computedKeyParameter(key) {
	class ComputedKeyParameter {
		[key]() {}
	}
	return 1;
}

assert.strictEqual(
	computedKeyParameter({
		toString() {
			effects.push('parameter computed key');
			return 'method';
		}
	}),
	1
);

function functionKey() {}
functionKey.toString = () => {
	effects.push('function computed key');
	return 'method';
};

class FunctionComputedKey {
	[functionKey]() {}
}

assert.deepStrictEqual(effects, [
	'number super class',
	'symbol super class',
	'computed key',
	'destructuring key',
	'parameter super class',
	'conditional parameter super class',
	'parseInt super class',
	'Symbol.keyFor super class',
	'parameter computed key',
	'function computed key'
]);
