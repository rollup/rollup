const key = {
	toString() {
		console.log('key');
		return 'method';
	}
};

class ComputedMethodKey {
	[key]() {}
}

class ComputedFieldKey {
	[key] = 1;
}

const objectWithComputedKey = { [key]: 1 };

function functionKey() {}
functionKey.toString = () => {
	console.log('function key');
	return 'method';
};

class ComputedFunctionKey {
	[functionKey]() {}
}

class ClassKey {
	static toString() {
		console.log('class key');
		return 'method';
	}
}

class ComputedClassKey {
	[ClassKey]() {}
}

class ComputedStringKey {
	['method']() {}
}

export function computedKeyParameter(key) {
	class ComputedKeyParameter {
		[key]() {}
	}
	return 1;
}

console.log('retained');
