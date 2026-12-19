const assert = require('node:assert/strict');
const { default: MagicString } = require('magic-string');

const pluginScopes = 'BGAAA,BHAHEC,DG,CCB,CBA';
const pluginNames = ['module', 'function', 'double', 'value'];

module.exports = defineTest({
	description: 'ignores the scopes of a plugin sourcemap when the output disables scopes',
	formats: ['es'],
	options: {
		output: { sourcemapScopes: false },
		plugins: [
			{
				name: 'scope-providing-transform',
				transform(code, id) {
					if (!id.endsWith('transformed.js')) return null;
					const magicString = new MagicString(code);
					magicString.appendLeft(0, '// transformed by a plugin\n');
					const map = magicString.generateMap({ hires: true });
					map.names = [...pluginNames];
					map.scopes = [pluginScopes];
					return { code: magicString.toString(), map };
				}
			}
		]
	},
	test(code, map) {
		assert.ok(code.includes('// transformed by a plugin'));
		assert.equal(map.scopes, undefined);
		assert.equal(map.ranges, undefined);
	}
});
