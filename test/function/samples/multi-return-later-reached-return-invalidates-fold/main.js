function f() {
	if (globalThis.a) return { prop: 0 };
	if (globalThis.effect()) return { prop: 1 };
	return { prop: 0 };
}

globalThis.effect = () => true;

let reached = false;
if (f().prop) {
	reached = true;
}
assert.strictEqual(reached, true);

function h() {
	if (globalThis.a) return () => 0;
	if (globalThis.effect()) return () => 1;
	return () => 0;
}

let callReached = false;
if (h()() === 1) {
	callReached = true;
}
assert.strictEqual(callReached, true);

function g(a) {
	if (a) return 'x';
	return 'y';
}

assert.strictEqual(g(true), 'x');

let unknownIsY = 'none';
if (g(globalThis.unknownArgument) === 'y') {
	unknownIsY = 'y';
}
assert.strictEqual(unknownIsY, 'y');
