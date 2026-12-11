class ExtendsNumber extends 42 {}

class ExtendsSymbol extends Symbol('symbol') {}

const nonConstructor = {};
class ExtendsObject extends nonConstructor {}

const arrowFunction = () => {};
class ExtendsArrowFunction extends arrowFunction {}

class ExtendsNull extends null {}

class Base {}
class Derived extends Base {}

function FunctionSuperClass() {}
class ExtendsFunction extends FunctionSuperClass {}

const key = {
	toString() {
		console.log('key');
		return 'method';
	}
};
class ComputedKey {
	[key]() {}
}

class ComputedStringKey {
	['method']() {}
}

class ComputedSymbolKey {
	[Symbol.iterator]() {}
}

console.log('retained');
