const assert = require('node:assert/strict');
const { getSystemExportRecorder } = require('../../../testHelpers.js');

const { context, definedValues, execute, last } = getSystemExportRecorder();

module.exports = defineTest({
	description:
		'exports anonymous functions in system declarations before evaluating later declarators',
	options: { output: { format: 'system' } },
	context: {
		...context,
		countExports: name => definedValues(name).length
	},
	exports() {
		execute();
		assert.equal(last('constFunction').name, 'constFunction');
		assert.equal(last('constFunctionExportsBefore'), 1);
		assert.equal(last('varFunction').name, 'varFunction');
		assert.equal(last('varFunctionExportsBefore'), 1);
	}
});
