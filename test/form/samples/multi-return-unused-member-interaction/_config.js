module.exports = defineTest({
	description:
		'removes calls to members of objects returned from functions with multiple returns that have no effects (#6488)',
	expectedWarnings: ['EMPTY_BUNDLE']
});
