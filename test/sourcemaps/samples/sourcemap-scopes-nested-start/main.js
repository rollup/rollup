function first(value) {
	if (value) {
		const inner = value + 1;
		return inner;
	}
	return 0;
}

export default first(1);
