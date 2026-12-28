module.exports = defineTest({
	description:
		'does not fold pure calls when an unanalysed body mutates a parameter via Object.assign'
});
