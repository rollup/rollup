import { debug } from './config.js';

for (const name of ['a', 'b']) if (debug) console.log(name);
console.log('after for-of');

for (const key in console.log('keys')) if (debug) console.log(key);
console.log('after for-in');

for (let i = 0; console.log('test'), i < 1; i += 1) if (debug) console.log(i);
console.log('after for');

let remaining = 1;
while (console.log('while'), remaining-- > 0) if (debug) console.log(remaining);
console.log('after while');

let doRemaining = 1;
do if (debug) console.log(doRemaining); while (console.log('do-while'), doRemaining-- > 0);
console.log('after do-while');

for (const name of ['a']) {
	if (debug) console.log(name);
}
console.log('after braced');

for (const name of ['a']) if (false) console.log(name); else console.log('alternate');
console.log('after alternate');
