assert.throws(() => {
	+1n;
}, TypeError);

assert.throws(() => void +1n, TypeError);

assert.throws(() => {
	typeof +1n;
}, TypeError);
