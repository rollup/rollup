const assert = require('node:assert/strict');
const { getSystemExportRecorder } = require('../../../testHelpers.js');

const { context, execute, last, valuesOf } = getSystemExportRecorder();

module.exports = defineTest({
	description: 'exports the assigned values when a destructured system export is named "v"',
	options: { output: { format: 'system' } },
	context,
	exports() {
		execute();
		assert.deepEqual(valuesOf('v'), [0, 1, 2]);
		assert.equal(last('other'), 3);
		assert.deepEqual(last('assignedValue'), [2, 3]);
	}
});
