'\uD800';

let literalBranchReached = false;
const loneSurrogate = '\uD800';
if (loneSurrogate) {
	literalBranchReached = true;
}
assert.ok(literalBranchReached);
assert.strictEqual(loneSurrogate.length, 1);
assert.notStrictEqual('\uD800', '\uD801');
assert.strictEqual('\uD800', '\uD800');
assert.strictEqual('a\uD800b'.charCodeAt(1), 0xd800);

let templateBranchReached = false;
const template = `\uD800`;
if (template) {
	templateBranchReached = true;
}
assert.ok(templateBranchReached);
assert.strictEqual(template.length, 1);
assert.strictEqual(template.charCodeAt(0), 0xd800);

const taggedCooked = (strings => strings[0])`\uD800`;
assert.strictEqual(taggedCooked.length, 1);
assert.strictEqual(taggedCooked.charCodeAt(0), 0xd800);

function withDirective() {
	'\uD800';
	return 'body kept';
}
assert.strictEqual(withDirective(), 'body kept');

assert.strictEqual('\uD83D' + '\uDE00', '😀');
