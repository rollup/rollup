const reduceAccumulator = { modified: false };
[1].reduce(accumulator => {
	accumulator.modified = true;
	return accumulator;
}, reduceAccumulator);
assert.ok(reduceAccumulator.modified ? true : false, 'reduce');

const reduceRightAccumulator = { modified: false };
[1].reduceRight(accumulator => {
	accumulator.modified = true;
	return accumulator;
}, reduceRightAccumulator);
assert.ok(reduceRightAccumulator.modified ? true : false, 'reduceRight');

const everyThisArgument = { modified: false };
[1].every(function () {
	this.modified = true;
}, everyThisArgument);
assert.ok(everyThisArgument.modified ? true : false, 'every');

const someThisArgument = { modified: false };
[1].some(function () {
	this.modified = true;
}, someThisArgument);
assert.ok(someThisArgument.modified ? true : false, 'some');

const filterThisArgument = { modified: false };
[1].filter(function () {
	this.modified = true;
}, filterThisArgument);
assert.ok(filterThisArgument.modified ? true : false, 'filter');

const findThisArgument = { modified: false };
[1].find(function () {
	this.modified = true;
}, findThisArgument);
assert.ok(findThisArgument.modified ? true : false, 'find');

const findIndexThisArgument = { modified: false };
[1].findIndex(function () {
	this.modified = true;
}, findIndexThisArgument);
assert.ok(findIndexThisArgument.modified ? true : false, 'findIndex');

const findLastThisArgument = { modified: false };
[1].findLast(function () {
	this.modified = true;
}, findLastThisArgument);
assert.ok(findLastThisArgument.modified ? true : false, 'findLast');

const findLastIndexThisArgument = { modified: false };
[1].findLastIndex(function () {
	this.modified = true;
}, findLastIndexThisArgument);
assert.ok(findLastIndexThisArgument.modified ? true : false, 'findLastIndex');

const forEachThisArgument = { modified: false };
[1].forEach(function () {
	this.modified = true;
}, forEachThisArgument);
assert.ok(forEachThisArgument.modified ? true : false, 'forEach');

const concatenatedElement = { modified: false };
[].concat(concatenatedElement)[0].modified = true;
assert.ok(concatenatedElement.modified ? true : false, 'concat');

const fillElement = { modified: false };
const filledArray = [1];
filledArray.fill(fillElement);
filledArray[0].modified = true;
assert.ok(fillElement.modified ? true : false, 'fill');

const splicedElement = { modified: false };
const splicedArray = [1];
splicedArray.splice(0, 1, splicedElement);
splicedArray[0].modified = true;
assert.ok(splicedElement.modified ? true : false, 'splice');

const mappedElement = { modified: false };
[1].map(() => mappedElement)[0].modified = true;
assert.ok(mappedElement.modified ? true : false, 'map');

const flatMappedElement = { modified: false };
[1].flatMap(() => flatMappedElement)[0].modified = true;
assert.ok(flatMappedElement.modified ? true : false, 'flatMap');
