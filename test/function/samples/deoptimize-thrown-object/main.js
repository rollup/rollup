const thrownDirectly = { mutated: false };
try {
	throw thrownDirectly;
} catch (error) {
	error.mutated = true;
}
assert.ok(thrownDirectly.mutated ? true : false, 'thrown directly');

const thrownByFunction = { mutated: false };
function throwObject() {
	throw thrownByFunction;
}
try {
	throwObject();
} catch (error) {
	error.mutated = true;
}
assert.ok(thrownByFunction.mutated ? true : false, 'thrown by a called function');

const thrownAsProperty = { mutated: false };
try {
	throw { nested: thrownAsProperty };
} catch ({ nested }) {
	nested.mutated = true;
}
assert.ok(thrownAsProperty.mutated ? true : false, 'thrown as a property');

const mutatedByHelper = { mutated: false };
function mutate(object) {
	object.mutated = true;
}
try {
	throw mutatedByHelper;
} catch (error) {
	mutate(error);
}
assert.ok(mutatedByHelper.mutated ? true : false, 'mutated by a helper function');
