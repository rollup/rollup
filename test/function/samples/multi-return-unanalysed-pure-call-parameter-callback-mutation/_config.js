module.exports = defineTest({
	description:
		'does not fold pure calls when an unanalysed body calls a callback that mutates outer state'
});
