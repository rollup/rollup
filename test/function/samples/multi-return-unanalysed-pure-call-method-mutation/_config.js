module.exports = defineTest({
	description: 'does not fold pure calls when an unanalysed body mutates local objects via methods'
});
