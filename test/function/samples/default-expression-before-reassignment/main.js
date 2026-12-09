import initial, { change, current } from './value';

assert.strictEqual(initial, 1);
change();
assert.strictEqual(initial, 1);
assert.strictEqual(current, 2);
