for (const name of ['a', 'b']) ;
console.log('after for-of');

for (const key in console.log('keys')) ;
console.log('after for-in');

for (let i = 0; console.log('test'), i < 1; i += 1) ;
console.log('after for');

let remaining = 1;
while (console.log('while'), remaining-- > 0) ;
console.log('after while');

let doRemaining = 1;
do ; while (console.log('do-while'), doRemaining-- > 0);
console.log('after do-while');

for (const name of ['a']) {
}
console.log('after braced');

for (const name of ['a']) console.log('alternate');
console.log('after alternate');
