const object = { a: 1, b: 2, c: 3 };
assert.strictEqual(delete (true ? object.a : 0), true);
assert.strictEqual(delete (false || object.b), true);
assert.strictEqual(delete (0, object.c), true);
assert.deepStrictEqual(object, { a: 1, b: 2, c: 3 });

let local = 1;
assert.strictEqual(delete (true ? local : 0), true);
assert.strictEqual(local, 1);

assert.throws(() => typeof (true ? undeclaredGlobal : 0), ReferenceError);
assert.throws(() => typeof (null ?? undeclaredGlobal), ReferenceError);
assert.throws(() => typeof (0, undeclaredGlobal), ReferenceError);
