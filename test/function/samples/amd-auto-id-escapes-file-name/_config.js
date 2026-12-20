const assert = require('node:assert/strict');

const amdExports = {};
let registeredId;

module.exports = defineTest({
	description: 'escapes single quotes in the file name used as AMD id via amd.autoId',
	options: {
		output: {
			amd: { autoId: true },
			entryFileNames: "quo'te.js",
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
		assert.equal(registeredId, "quo'te");
		assert.equal(amdExports.value, 1);
	}
});
