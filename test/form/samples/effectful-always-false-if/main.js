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
