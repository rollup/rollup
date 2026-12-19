globalThis.callbackRuns = 0;

function getRunner() {
	if (globalThis.methodCallbackFlag) {
		return {
			run(callback) {
				try {
					callback();
				} catch {}
			}
		};
	}
	return {
		run(callback) {
			callback();
		}
	};
}

function callback() {
	globalThis.callbackRuns++;
}

globalThis.methodCallbackFlag = true;
getRunner().run(callback);

assert.strictEqual(globalThis.callbackRuns, 1);
