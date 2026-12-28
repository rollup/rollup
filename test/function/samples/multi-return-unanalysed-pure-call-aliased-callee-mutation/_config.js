module.exports = defineTest({
	description:
		'does not fold pure calls when an unanalysed body calls an aliased local function that mutates outer state'
});
