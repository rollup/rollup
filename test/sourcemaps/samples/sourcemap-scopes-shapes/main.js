const named = function inner(value) {
	if (value) console.log(1);
	else if (value > 1) console.log(2);
	return value;
};

function run(value) {
	switch (
		(innerValue => {
			const inArrow = innerValue;
			return inArrow;
		})(value)
	) {
		case 1: {
			const inCase = 2;
			console.log(inCase);
		}
	}
}

export default run(named(1));
