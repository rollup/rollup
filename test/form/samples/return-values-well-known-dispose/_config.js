module.exports = defineTest({
	description:
		'does not fold conditionals merging well-known dispose symbols with known truthy values as the symbols may be undefined at runtime'
});
