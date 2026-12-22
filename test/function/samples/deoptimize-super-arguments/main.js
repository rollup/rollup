const passed = { mutated: false };
const passedFromArrow = { mutated: false };
const passedToFunction = { mutated: false };
let callbackRan = false;

class Base {
	constructor(object, callback) {
		object.mutated = true;
		if (callback) callback();
	}
}

new (class extends Base {
	constructor() {
		super(passed, () => (callbackRan = true));
	}
})();

new (class extends Base {
	constructor() {
		(() => super(passedFromArrow))();
	}
})();

function FunctionBase(object) {
	object.mutated = true;
}

new (class extends FunctionBase {
	constructor() {
		super(passedToFunction);
	}
})();

assert.ok(passed.mutated ? true : false);
assert.ok(passedFromArrow.mutated ? true : false);
assert.ok(passedToFunction.mutated ? true : false);
assert.ok(callbackRan ? true : false);
