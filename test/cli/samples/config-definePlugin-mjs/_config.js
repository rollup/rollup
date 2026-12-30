const { hasEsBuild } = require('../../../testHelpers');

module.exports = defineTest({
	skip: !hasEsBuild,
	description: 'uses mjs config file with a plugin wrapped by definePlugin',
	spawnArgs: ['--config', 'rollup.config.mjs'],
	execute: true
});
