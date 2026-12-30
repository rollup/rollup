module.exports = defineTest({
	description: 'uses cjs config file with a plugin wrapped by definePlugin',
	spawnArgs: ['--config', 'rollup.config.js'],
	execute: true
});
