function outer(value) {
	return value + 1;
}

function inner(value) {
	return value * 2;
}

export const result = outer(1) + inner(2);

export { inner, outer };
