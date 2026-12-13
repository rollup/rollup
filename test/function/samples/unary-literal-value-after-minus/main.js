const a = 10;

assert.strictEqual(a-~0, 11);
assert.strictEqual(a-+'-1', 11);
assert.strictEqual(a-~-1, 10);
assert.strictEqual(a-+'-0', 10);
assert.strictEqual(a-+'-1e999', Infinity);
assert.strictEqual(a+-'1', 9);
assert.strictEqual(a+~0, 9);
assert.strictEqual(a-!0, 9);
assert.strictEqual(a-typeof 1, NaN);
assert.strictEqual(a-void 0, NaN);
