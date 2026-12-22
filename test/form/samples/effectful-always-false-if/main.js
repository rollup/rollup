if (coin() && false) {
	unreachable();
}

if (coin() && (observe(), false)) {
	unreachable();
}

if (outer)
	if (coin() && false) {
		var hoisted = unreachable();
	}
observe(hoisted);

if (/*#__PURE__*/ create() && observe() && false) {}

if (/* comment with ( and ) */ (observe(), false) /* ) */) {}

if (observe() && Math.random && false) {}

if (condition ? 0 : false) {}

if (condition ? (observe(), 0) : (report(), false)) {}

if ((observe(), true) ? 0 : false) {}

if (true ? (report(), false) : (unreachable(), false)) {}

if (coin() && (observe() ? 0 : false)) {}

if (coin() // keep the line break
&& false) {} observe();

if (coin() // keep the line break
? 0 : false) {} observe();
