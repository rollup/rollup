System.register('bundle', ['constructor', 'custom/to-string.js', 'hasOwnProperty', 'custom/proto.js'], (function () {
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
