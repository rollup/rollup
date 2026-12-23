const unknownKey = globalThis.unknownKey;

class ComputedUnknownMethodKey {
	[unknownKey]() {}
}

class ComputedUnknownFieldKey {
	[unknownKey] = 1;
}

({ [unknownKey]: 1 });

console.log('retained');
