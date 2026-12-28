const calls = [];
function getObject(name) {
	calls.push(name);
	return { key: true };
}

for (true ? 'key' in getObject('expression') : 0; false; ) {}

for (let found = true ? 'key' in getObject('declaration') : 0, done = false; !done; done = true) {
	assert.strictEqual(found, true);
}

let assigned;
for (true ? (assigned = 'key' in getObject('assignment')) : 0; false; ) {}
for (true ? assigned = [assigned, 'key' in getObject('nested assignment')] : 0; false; ) {}
assert.deepStrictEqual(assigned, [true, true]);

for (let test = true ? object => 'key' in object : 0, done = false; !done; done = true) {
	assert.strictEqual(test(getObject('arrow function')), true);
}

for (false ? 0 : true ? /* ( */ 'key' in getObject('nested conditional') && calls.push('and') : 0; false; ) {}

for (true ? ('key' in getObject('parenthesized')) : 0; false; ) {}

for (; true ? 'key' in getObject('test') && calls.length < 10 : 0; ) {}

assert.deepStrictEqual(calls, [
	'expression',
	'declaration',
	'assignment',
	'nested assignment',
	'arrow function',
	'nested conditional',
	'and',
	'parenthesized',
	'test',
	'test'
]);
