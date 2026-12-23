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

({ [key]: 1 });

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

function computedKeyParameter(key) {
	return 1;
}

console.log('retained');

export { computedKeyParameter };
