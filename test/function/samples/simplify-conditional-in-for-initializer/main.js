let count = 0;
function getObject() {
	count++;
	return {};
}

for (true ? '' in getObject() : 0; false; ) {}

let assigned;
for (true ? assigned = '' in getObject() : 0; false; ) {}

let declared;
for (let value = true ? '' in getObject() : 0; ; ) {
	declared = value;
	break;
}

for (true ? false ? 0 : '' in getObject() : 0; false; ) {}

for (true ? false || '' in getObject() : 0; false; ) {}

function runWithUnknownCondition(condition) {
	for (condition ? 0 : true ? '' in getObject() : 0; false; ) {}
}
runWithUnknownCondition(globalThis.__unknown);

for (true ? ('' in getObject()) : 0; false; ) {}

assert.strictEqual(count, 7);
assert.strictEqual(assigned, false);
assert.strictEqual(declared, false);
