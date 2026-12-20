const assert = require('node:assert/strict');

let registeredName;

module.exports = defineTest({
	description: 'escapes single quotes in the SystemJS registered name taken from output.name',
	options: {
		output: {
			format: 'system',
			name: "quo'te"
		}
	},
	context: {
		System: {
			register(name) {
				registeredName = name;
			}
		}
	},
	exports() {
		assert.equal(registeredName, "quo'te");
	}
});
