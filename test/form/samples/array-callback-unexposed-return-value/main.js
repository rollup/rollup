const everyResult = { modified: false };
[1].every(value => (console.log(value), everyResult));
if (everyResult.modified) console.log('removed');

const someResult = { modified: false };
[1].some(value => (console.log(value), someResult));
if (someResult.modified) console.log('removed');

const filterResult = { modified: false };
[1].filter(value => (console.log(value), filterResult));
if (filterResult.modified) console.log('removed');

const findResult = { modified: false };
[1].find(value => (console.log(value), findResult));
if (findResult.modified) console.log('removed');

const findIndexResult = { modified: false };
[1].findIndex(value => (console.log(value), findIndexResult));
if (findIndexResult.modified) console.log('removed');

const findLastResult = { modified: false };
[1].findLast(value => (console.log(value), findLastResult));
if (findLastResult.modified) console.log('removed');

const findLastIndexResult = { modified: false };
[1].findLastIndex(value => (console.log(value), findLastIndexResult));
if (findLastIndexResult.modified) console.log('removed');

const forEachResult = { modified: false };
[1].forEach(value => (console.log(value), forEachResult));
if (forEachResult.modified) console.log('removed');

const select = (value, useValue) => (useValue ? value : 'removed');
console.log([1].filter(value => select(value, true)));
