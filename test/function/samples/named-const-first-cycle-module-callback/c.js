import { value } from './b.js';

export function inspect() {
	(() => {
		if (value.flag) assert.ok(true);
	})();
}
