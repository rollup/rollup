const unknownKey = globalThis.unknownKey;

class ComputedUnknownMethodKey {
	[unknownKey]() {}
}

class ComputedUnknownFieldKey {
	[unknownKey] = 1;
}

const objectWithUnknownComputedKey = { [unknownKey]: 1 };

class ComputedStringKey {
	['method']() {}
}

class ComputedNullKey {
	[null]() {}
}

console.log('retained');
