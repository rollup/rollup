module.exports = defineTest({
	description:
		'does not fold pure calls when a sequence expression callee calls a local mutating function'
});
