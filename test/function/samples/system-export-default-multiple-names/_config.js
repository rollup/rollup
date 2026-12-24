const assert = require('node:assert/strict');
const { getSystemExportRecorder } = require('../../../testHelpers.js');

const { context, execute, last } = getSystemExportRecorder();

module.exports = defineTest({
	description: 'exports a default export under all its names when using SystemJS',
	options: { output: { format: 'system' } },
	context,
	exports() {
		execute();
		assert.equal(last('Button'), 'button');
		assert.equal(last('default'), 'button');
		assert.equal(last('Link'), 'link');
		assert.equal(last('Anchor'), 'link');
		assert.equal(last('Dialog').name, 'default');
		assert.equal(last('Modal'), last('Dialog'));
	}
});
