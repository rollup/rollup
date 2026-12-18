const p = { flag: true };
const o = { __proto__: p };
o[globalThis.key] = 1;
console.log(p.flag ? 'a' : 'b');
