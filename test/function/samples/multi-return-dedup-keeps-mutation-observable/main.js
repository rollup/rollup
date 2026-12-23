const shared = { value: 0 };

function factory() {
	if (globalThis.c) return () => shared;
	return () => shared;
}

factory()().value = 42;

assert.equal(shared.value, 42);
