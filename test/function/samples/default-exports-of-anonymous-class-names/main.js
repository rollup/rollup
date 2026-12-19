import Declaration from './declaration.js';
import Expression from './expression.js';
import StaticName from './static-name.js';

assert.strictEqual(Declaration.name, 'default');
assert.strictEqual(Declaration.observedName, 'default');
assert.deepStrictEqual(Object.getOwnPropertyDescriptor(Declaration, 'name'), {
	value: 'default',
	writable: false,
	enumerable: false,
	configurable: true
});
assert.strictEqual(Expression.name, 'default');
assert.strictEqual(StaticName.name, 'custom');
