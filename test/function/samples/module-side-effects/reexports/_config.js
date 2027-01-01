const assert = require('node:assert');
const sideEffects = [];

module.exports = defineTest({
	description: 'handles reexporting values when module side-effects are false',
	warnings(warnings) {
		assert.deepStrictEqual(
			warnings.map(warning => warning.code),
			['CIRCULAR_DEPENDENCY']
		);
	},
	context: {
		sideEffects
	},
	code(code) {
		assert.ok(!code.includes("sideEffects.push('unused-namespace')"));
		assert.ok(code.includes("sideEffects.push('named-alias')"));
	},
	exports({ aliasPlotResult, cycleValue, plotResult, renamedValue }) {
		assert.deepStrictEqual(sideEffects.toSorted(), ['cycle-a', 'dep1', 'named-alias']);
		assert.strictEqual(plotResult, 'plot(Dot)');
		assert.strictEqual(aliasPlotResult, 'plot(Dot)');
		assert.strictEqual(renamedValue, 'renamed');
		assert.strictEqual(cycleValue, 'cycle');
	},
	options: {
		plugins: [
			{
				name: 'retain-selected-dependencies',
				transform(_code, id) {
					return ['cycle-a.js', 'named-alias.js', 'plot.js', 'unused-effect.js'].some(file =>
						id.endsWith(file)
					)
						? { moduleSideEffects: true }
						: null;
				}
			}
		],
		treeshake: {
			moduleSideEffects: false
		}
	}
});
