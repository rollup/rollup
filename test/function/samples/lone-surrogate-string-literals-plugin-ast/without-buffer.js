let literalBranchReached = false;
const loneSurrogate = '\uD800';
if (loneSurrogate) {
	literalBranchReached = true;
}
assert.ok(literalBranchReached);
assert.strictEqual('a\uD800b'.charCodeAt(1), 0xd800);
assert.strictEqual(`\uD800`.charCodeAt(0), 0xd800);
