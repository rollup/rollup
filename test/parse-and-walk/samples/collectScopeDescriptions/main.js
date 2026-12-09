function outer(first, second) {
	const inner = first;
	{
		let blockScoped;
		blockScoped;
	}
	try {
		throw new Error('failed');
	} catch (error) {
		error;
	}
	return second;
}

function hoisting() {
	{
		var hoisted;
	}
	return hoisted;
}

function withoutIdentifiers() {
	return 1;
}

class Example {
	static {
		let staticScoped;
		staticScoped;
	}
}

const arrow = parameter => parameter;
const functionExpression = function namedFunction(argument) {
	return namedFunction;
};
const classExpression = class NamedClass {
	method() {
		return NamedClass;
	}
};

for (let index = 0; index < 1; index++) {
	index;
}
for (const item of [1]) {
	item;
}

const discriminant = (() => value)();
switch (discriminant) {
	case 1: {
		const caseLocal = 1;
		caseLocal;
	}
}

switch ((() => value)()) {
	case 1:
		value;
		break;
}

let decorated;
decorated = @decorate(() => value) class Decorated {
	method() {
		value;
	}
};

const emoji = '😀'; function afterEmoji(argument) { return argument; }
