const counters = { value: 0 };

class Counter {
	static instances = 0;

	static {
		Counter.instances += 1;
	}

	constructor(label) {
		this.label = label;
	}

	increment(step) {
		counters.value += step;
		return counters.value;
	}
}

export function exercise(iterable) {
	const classExpression = class Named {
		method() {
			return counters;
		}
	};
	let status = classExpression.prototype.method() ? 'used' : 'none';
	try {
		new Counter('a').increment(1);
	} catch (error) {
		status = error.message;
	}
	for (let index = 0; index < 1; index++) {
		status += index;
	}
	for (const key in iterable) {
		status += key;
	}
	for (const value of [1]) {
		status += value;
	}
	switch (status) {
		case 'used01': {
			const inCase = inCaseHelper();
			status += inCase;
		}
	}
	return status;
}

function inCaseHelper() {
	return 'case';
}

export class StaticBlockHoisting {
	static {
		{
			var hoistedInStaticBlock = 1;
		}
		counters.value += hoistedInStaticBlock;
	}
}

export class StaticBlockRedeclaration {
	static {
		var shared = (counters.value += 1);
		function shared() {}
		counters.value += shared;
	}
}

export class StaticBlockSeparateVars {
	static {
		var separate = 'first';
		this.first = separate;
	}

	static {
		var separate = 'second';
		this.second = separate;
	}
}

export default Counter;
