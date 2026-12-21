System.register('bundle', ['paths/constructor.js', 'paths/toString.js', 'paths/hasOwnProperty.js', 'paths/__proto__.js'], (function () {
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
