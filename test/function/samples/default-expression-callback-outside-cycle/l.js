import './e.js';
import value from './v.js';

export function inspect() {
	assert.throws(() => value, ReferenceError);
}
