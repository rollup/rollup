const assert = require('node:assert/strict');

const amdExports = {};
let registeredId;

module.exports = defineTest({
	description: 'escapes backslashes and single quotes in an explicit amd.id',
	options: {
		output: {
			amd: { id: "quo\\'te" },
			format: 'amd'
		}
	},
	context: {
		define(id, _dependencies, factory) {
			registeredId = id;
			factory(amdExports);
		}
	},
	exports() {
		assert.equal(registeredId, "quo\\'te");
		assert.equal(amdExports.value, 1);
	}
});
