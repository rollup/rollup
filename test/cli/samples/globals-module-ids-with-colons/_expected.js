(function (promises_js, virtual_mathematics) {
	'use strict';

	assert.equal(virtual_mathematics.max(1, 2, 3), 3);
	assert.ok(promises_js.resolve().then);

})(Promise, Math);
