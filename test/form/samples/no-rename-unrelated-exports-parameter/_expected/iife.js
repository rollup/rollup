var bundle = (function () {
	'use strict';

	var modules = {
		foo: (unused, exports) => {
			console.log(exports.bar);
			eval('exports.bar = 1');
		}
	};
	var modules_default = modules;

	return modules_default;

})();
