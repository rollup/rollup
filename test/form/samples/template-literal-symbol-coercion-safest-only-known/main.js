export function fromParameter(value) {
	const unused = `${value}`;
	return 1;
}

export function shadowed() {
	const Symbol = () => 's';
	const unused = `${Symbol()}`;
	return 2;
}

function tag() {}
tag`${Symbol('tagged')}`;

const unknown = `${Math.random()}`;
