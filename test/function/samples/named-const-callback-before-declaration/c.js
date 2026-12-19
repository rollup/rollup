import { value } from './b.js';

export function inspect() {
	assert.throws(() => {
		if (value.flag) assert.ok(true);
	}, ReferenceError);
}
