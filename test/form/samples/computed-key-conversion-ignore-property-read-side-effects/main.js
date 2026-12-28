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

export function computedKeyParameter(key) {
	class ComputedKeyParameter {
		[key]() {}
	}
	return 1;
}
