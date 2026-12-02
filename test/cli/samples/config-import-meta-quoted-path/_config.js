module.exports = defineTest({
	description:
		'provides correct import.meta values in bundled configs when the config path contains a single quote',
	spawnArgs: ['-c', "config'with-quote/rollup.config.js", '--bundleConfigAsCjs']
});
