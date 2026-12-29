module.exports = defineTest({
	description: 'still tree-shakes bindings for indirect or removed eval calls',
	expectedWarnings: ['EVAL']
});
