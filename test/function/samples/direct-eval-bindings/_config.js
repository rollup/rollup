module.exports = defineTest({
	description: 'keeps bindings visible to direct eval',
	options: {
		onLog(_level, log) {
			if (log.code !== 'EVAL') throw new Error(`Unexpected log code: ${log.code}`);
		}
	}
});
