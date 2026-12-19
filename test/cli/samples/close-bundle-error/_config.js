const assert = require('node:assert/strict');
const { assertIncludes } = require('../../../testHelpers.js');

module.exports = defineTest({
	description: 'reports the rendering error when closing the bundle fails as well',
	spawnArgs: ['--config', 'rollup.config.mjs'],
	// We expect an error and want to make assertions about the output
	error: () => true,
	stderr: stderr => {
		assertIncludes(stderr, '[!] (plugin primary) RollupError: [plugin primary] Rendering failed');
		assertIncludes(stderr, 'Bundle closed');
		assert.ok(!stderr.includes('Close bundle failed'));
	}
});
