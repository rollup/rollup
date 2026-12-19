module.exports = defineTest({
	description:
		'does not fold pure calls when an unanalysed body mutates outer state through an alias'
});
