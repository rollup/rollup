const everyResult = { modified: false };
[1].every(value => (console.log(value), everyResult));

const someResult = { modified: false };
[1].some(value => (console.log(value), someResult));

const filterResult = { modified: false };
[1].filter(value => (console.log(value), filterResult));

const findResult = { modified: false };
[1].find(value => (console.log(value), findResult));

const findIndexResult = { modified: false };
[1].findIndex(value => (console.log(value), findIndexResult));

const findLastResult = { modified: false };
[1].findLast(value => (console.log(value), findLastResult));

const findLastIndexResult = { modified: false };
[1].findLastIndex(value => (console.log(value), findLastIndexResult));

const forEachResult = { modified: false };
[1].forEach(value => (console.log(value), forEachResult));

const select = (value, useValue) => (value );
console.log([1].filter(value => select(value)));
