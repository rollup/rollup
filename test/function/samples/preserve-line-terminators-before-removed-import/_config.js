const assert = require('node:assert');

// The sources are synthesised because .gitattributes normalises every
// committed file to LF.
const terminators = { cr: '\r', ls: '\u2028', ps: '\u2029' };
const modules = {
	main: Object.keys(terminators)
		.map(name => `export { ${name} } from './${name}';`)
		.join('\n'),
	dep: 'export const value = 42;'
};
for (const [name, terminator] of Object.entries(terminators)) {
	modules[name] =
		`debugger${terminator}import { value } from './dep'\nexport const ${name} = value;\n`;
}

module.exports = defineTest({
	description: 'keeps a CR, LS or PS line terminator in front of a removed import',
	options: {
		input: 'main',
		plugins: [
			{
				name: 'test-modules',
				resolveId: id => id.replace(/^\.\//, ''),
				load: id => modules[id]
			}
		]
	},
	exports(exports) {
		assert.strictEqual(exports.cr, 42);
		assert.strictEqual(exports.ls, 42);
		assert.strictEqual(exports.ps, 42);
	}
});
