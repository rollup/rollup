const check = callback => callback();
const decorate = () => target => target;

@decorate(() => 1)
export class Decorated {
	method() {
		return 1;
	}
}

export const Expression = @decorate(() => 2) class {
	method() {
		return 2;
	}
};

export function choose(value) {
	switch (check(() => value)) {
		case 1:
			return () => 1;
		default:
			return () => 2;
	}
}
