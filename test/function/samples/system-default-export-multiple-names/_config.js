const assert = require('node:assert/strict');
const { getSystemExportRecorder } = require('../../../testHelpers.js');

const { context, execute, last } = getSystemExportRecorder();

module.exports = defineTest({
	description: 'exports a default export expression under all its names in system output',
	options: { output: { format: 'system' } },
	context,
	exports() {
		execute();
		assert.deepEqual(last('default'), { debug: false });
		assert.equal(last('config'), last('default'));
		assert.equal(last('Button')(), 'button');
		assert.equal(last('DefaultButton'), last('Button'));
		assert.equal(last('Model').name, 'default');
		assert.equal(last('BaseModel'), last('Model'));
	}
});
