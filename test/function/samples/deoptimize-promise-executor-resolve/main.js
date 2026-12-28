const state = { loaded: false };
const stateFromNamedExecutor = { loaded: false };

function executor(resolve) {
	resolve(stateFromNamedExecutor);
}

module.exports = Promise.all([
	new Promise(resolve => resolve(state)).then(value => {
		value.loaded = true;
		assert.ok(state.loaded ? true : false);
	}),
	new Promise(executor).then(value => {
		value.loaded = true;
		assert.ok(stateFromNamedExecutor.loaded ? true : false);
	})
]);
