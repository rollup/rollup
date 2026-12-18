const literalPrototype = { mutated: false };
Object.getPrototypeOf({ __proto__: literalPrototype }).mutated = true;
assert.strictEqual(
	literalPrototype.mutated ? 'mutated' : 'unchanged',
	'mutated',
	'Object.getPrototypeOf'
);

const reflectedPrototype = { mutated: false };
Reflect.getPrototypeOf({ __proto__: reflectedPrototype }).mutated = true;
assert.strictEqual(
	reflectedPrototype.mutated ? 'mutated' : 'unchanged',
	'mutated',
	'Reflect.getPrototypeOf'
);

const createdPrototype = { mutated: false };
Object.getPrototypeOf(Object.create(createdPrototype)).mutated = true;
assert.strictEqual(
	createdPrototype.mutated ? 'mutated' : 'unchanged',
	'mutated',
	'Object.create'
);

const prototypeWithDeletedProperty = { present: true };
delete Object.getPrototypeOf({ __proto__: prototypeWithDeletedProperty }).present;
assert.strictEqual(
	prototypeWithDeletedProperty.present ? 'present' : 'deleted',
	'deleted',
	'delete'
);

class Base {
	static mutated = false;
}
class Derived extends Base {}
Object.getPrototypeOf(Derived).mutated = true;
assert.strictEqual(Base.mutated ? 'mutated' : 'unchanged', 'mutated', 'super class');
