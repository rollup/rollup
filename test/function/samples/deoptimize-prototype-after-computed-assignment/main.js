const proto = { mutated: false };
const object = { __proto__: proto };
object[globalThis.unknownKey] = 1;
Object.getPrototypeOf(object).mutated = true;
assert.strictEqual(proto.mutated ? 'mutated' : 'unchanged', 'mutated');
