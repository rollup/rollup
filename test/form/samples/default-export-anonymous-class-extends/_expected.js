function foo(val) {
	return val;
}

const main = { default: class extends foo(/1/) {} }.default;

export { main as default };
