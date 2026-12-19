import value from './b.js';

export function inspect() {
	assert.throws(() => value, ReferenceError);
}
