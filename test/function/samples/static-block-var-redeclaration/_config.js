module.exports = defineTest({
	description: 'allows var and function declarations with the same name in a static block',
	// Acorn wrongly rejects this legal code: a static block body is a FunctionBody,
	// so like in a function body the declarations share one var scope. V8 accepts it
	// and the var initialisation wins.
	verifyAst: false
});
