assert.throws(() => {
	1n + 1;
}, TypeError);

assert.throws(() => {
	1 * 1n;
}, TypeError);

assert.throws(() => {
	1n >>> 1n;
}, TypeError);

assert.throws(() => {
	1n - '1';
}, TypeError);

assert.throws(() => {
	1n * null;
}, TypeError);

assert.throws(() => {
	1n + true;
}, TypeError);

assert.throws(() => {
	1n - /a/;
}, TypeError);

assert.throws(() => {
	true - 1n;
}, TypeError);

assert.throws(() => {
	1n / 0n;
}, RangeError);

assert.throws(() => void (1n % 0n), RangeError);
