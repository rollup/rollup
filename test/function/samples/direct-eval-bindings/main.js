import { offset } from './offset.js';

const factor = 2;

const read = count => eval('count');

function outer(value) {
	const local = { amount: 3 };
	return () => eval('value * factor + local.amount + offset');
}

assert.strictEqual(read(42), 42);
assert.strictEqual(outer(10)(), 24);

function extra() {
	return eval('arguments[0].answer');
}

assert.strictEqual(extra({ answer: 42 }), 42);

let enabled = false;
eval('enabled = true');
assert.strictEqual(enabled ? 'yes' : 'no', 'yes');

function original() {}
eval('original = () => { enabled = false; }');
original();
assert.strictEqual(enabled, false);
