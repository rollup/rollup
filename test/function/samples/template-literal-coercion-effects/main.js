import { symbol } from './values.js';

assert.throws(() => {
	const unused = `${symbol}`;
}, TypeError);

const calls = [];
const value = {
	toString() {
		calls.push('toString');
		return 'value';
	}
};
const unused = `${value}`;
assert.deepStrictEqual(calls, ['toString']);

assert.doesNotThrow(() => {
	(() => {})`${symbol}`;
});
