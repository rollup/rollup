module.exports = defineTest({
	description:
		'does not fold pure calls when a called local function is reassigned later in the bind phase'
});
