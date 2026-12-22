module.exports = defineTest({
	description:
		'retains unused classes whose definition throws or converts a computed key, and removes classes without definition side effects',
	expectedWarnings: ['MISSING_EXPORT']
});
