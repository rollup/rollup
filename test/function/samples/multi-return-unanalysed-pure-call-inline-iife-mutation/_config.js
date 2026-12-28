module.exports = defineTest({
	description:
		'does not fold pure calls when an unanalysed body runs an inline function that mutates outer state'
});
