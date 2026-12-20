import { add } from './math.js';

const result = add(1, 2);
const removed = 42;

function outer(value) {
	{
		let scoped = value + 1;
		return scoped;
	}
}

console.log(outer(result));
