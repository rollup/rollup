import value from './main.js';

assert.throws(() => {
	value();
}, ReferenceError);
assert.throws(() => value, ReferenceError);
assert.throws(() => {
	return value;
}, ReferenceError);
