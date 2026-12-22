function test1() {
	return true ?
		/* kept */

		true ?
			'expected' :
			'unexpected' :
		'unexpected';
}
assert.strictEqual(test1(), 'expected');

function test2() {
	return false ?
		'unexpected' :
		/* kept */

		false ?
			'unexpected' :
			'expected';
}
assert.strictEqual(test2(), 'expected');

function test3() {
	return true &&
		/* kept */

		'expected'  || false;
}
assert.strictEqual(test3(), 'expected');

function test4(value) {
	return true &&
		value  || false;
}
assert.strictEqual(test4('expected'), 'expected');

function test5() {
	return 'removed',
		/* kept */

		'expected';
}
assert.strictEqual(test5(), 'expected');

try {
  throw true ?

    new Error('expected') :
    null;
} catch (err) {
	assert.strictEqual(err.message, 'expected');
}

function* test6() {
	yield false ||
	'expected'
}
assert.strictEqual(test6().next().value, 'expected');

function test7() {
	var x;
	return x = /* kept */
		'expected';
}
assert.strictEqual(test7(), 'expected');

function returnWithBlockComment() {
	return true && /* first line
		second line */ 42;
}
assert.strictEqual(returnWithBlockComment(), 42);

function* yieldWithBlockComment() {
	yield false || /* avoid joining *
/ inside the comment */ 42;
}
assert.strictEqual(yieldWithBlockComment().next().value, 42);

function throwWithBlockComment() {
	throw true ? /* first line
		second line */ new Error('expected') : null;
}
assert.throws(throwWithBlockComment, /expected/);

function nestedAssignment() {
	let unused;
	return unused = true && /* first line
		second line */ 42;
}
assert.strictEqual(nestedAssignment(), 42);

function nestedSequence() {
	return 0, true && /* first line
		second line */ 42;
}
assert.strictEqual(nestedSequence(), 42);

function conditionalTest(value) {
	return true && /* first line
		second line */ value ? 42 : 0;
}
assert.strictEqual(conditionalTest(true), 42);
