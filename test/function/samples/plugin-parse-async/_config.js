const assert = require('node:assert/strict');

module.exports = defineTest({
	description: 'plugins can parse asynchronously with `this.parse(code, { async: true })`',
	options: {
		plugins: [
			{
				name: 'test',
				async buildStart() {
					const ast = await this.parse('const answer = 41;', { async: true });
					assert.equal(ast.body[0].type, 'VariableDeclaration');
					assert.equal(ast.body[0].declarations[0].id.name, 'answer');
					const syncAst = this.parse('const answer = 41;', { async: false });
					assert.equal(syncAst.body[0].type, 'VariableDeclaration');
					const runtimeFlag = true;
					const runtimeResult = this.parse('const answer = 41;', { async: runtimeFlag });
					assert.ok(runtimeResult instanceof Promise);
					assert.equal((await runtimeResult).body[0].declarations[0].id.name, 'answer');
					const astWithOptions = await this.parse('return 41;', {
						async: true,
						allowReturnOutsideFunction: true
					});
					assert.equal(astWithOptions.body[0].type, 'ReturnStatement');
					const jsxAst = await this.parse('const element = <div />;', { async: true, jsx: true });
					assert.equal(jsxAst.body[0].declarations[0].init.type, 'JSXElement');
					assert.throws(() => this.parse('const answer = ;', { async: false }), {
						code: 'PARSE_ERROR'
					});
				},
				async transform(code) {
					const { ast, codeEditor } = await this.parse(code, {
						async: true,
						codeEditor: true
					});
					for (const node of ast.body) {
						if (node.type === 'VariableDeclaration') {
							for (const declaration of node.declarations) {
								if (declaration.id.name === 'answer') {
									codeEditor.overwrite(declaration.init.start, declaration.init.end, '42');
								}
							}
						}
					}
					return { code: codeEditor.toString(), map: codeEditor.generateMap() };
				}
			}
		]
	}
});
