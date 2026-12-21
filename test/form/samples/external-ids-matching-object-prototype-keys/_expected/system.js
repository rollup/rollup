System.register('bundle', ['constructor', 'toString', 'hasOwnProperty', '__proto__'], (function () {
	'use strict';
	var constructorValue, toStringValue, hasOwnPropertyValue, protoValue;
	return {
		setters: [function (module) {
			constructorValue = module.default;
		}, function (module) {
			toStringValue = module.default;
		}, function (module) {
			hasOwnPropertyValue = module.default;
		}, function (module) {
			protoValue = module.default;
		}],
		execute: (function () {

			console.log(constructorValue, toStringValue, hasOwnPropertyValue, protoValue);

		})
	};
}));
