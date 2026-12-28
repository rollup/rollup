function pick(flag) {
	if (flag) return Symbol.dispose;
	if (globalThis.other) return Symbol.asyncDispose;
	return 1;
}

if (pick(globalThis.flag)) {
	console.log('truthy');
} else {
	console.log('falsy');
}
