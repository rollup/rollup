function getTarget() {
	if (globalThis.flag) {
		return {
			run() {}
		};
	}
	return {
		run() {}
	};
}

getTarget().run();
