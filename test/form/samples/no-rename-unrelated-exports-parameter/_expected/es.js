var modules = {
	foo: (unused, exports) => {
		console.log(exports.bar);
		eval('exports.bar = 1');
	}
};
var modules_default = modules;

export { modules_default as default };
