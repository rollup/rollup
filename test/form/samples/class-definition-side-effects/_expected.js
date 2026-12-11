class ExtendsNumber extends 42 {}

class ExtendsSymbol extends Symbol('symbol') {}

const nonConstructor = {};
class ExtendsObject extends nonConstructor {}

const arrowFunction = () => {};
class ExtendsArrowFunction extends arrowFunction {}

const key = {
	toString() {
		console.log('key');
		return 'method';
	}
};
class ComputedKey {
	[key]() {}
}

console.log('retained');
