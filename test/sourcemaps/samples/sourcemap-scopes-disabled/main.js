export function outer(value) {
	if (value) {
		const scoped = value + 1;
		return scoped;
	}
	return 0;
}

export const result = outer(1);
