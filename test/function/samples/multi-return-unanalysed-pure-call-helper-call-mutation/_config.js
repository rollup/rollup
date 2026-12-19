module.exports = defineTest({
	description:
		'does not fold pure calls when an unanalysed body calls a helper that mutates outer state'
});
