const assert = require('node:assert/strict');

module.exports = defineTest({
	description: 'uses the start offset of a scope as a log position',
	options: {
		plugins: [
			{
				name: 'scope-position',
				async transform(code) {
					const { error } = this;
					let loggedError;
					let identifierScopeStart;
					await this.parseAndWalk(
						code,
						{
							Identifier(node, { scope }) {
								if (node.name !== 'value' || identifierScopeStart !== undefined) {
									return;
								}
								identifierScopeStart = scope.start;
								try {
									error('Found the value', scope.start);
								} catch (error_) {
									loggedError = error_;
								}
							}
						},
						{ collectScopes: true }
					);
					assert.equal(
						typeof identifierScopeStart,
						'number',
						'scope positions are offsets into the code'
					);
					assert.equal(loggedError?.loc?.line, 3);
					assert.equal(loggedError?.loc?.column, 'export '.length);
					assert.match(loggedError?.frame, /export function getValue\(\) \{/);
					return null;
				}
			}
		]
	}
});
