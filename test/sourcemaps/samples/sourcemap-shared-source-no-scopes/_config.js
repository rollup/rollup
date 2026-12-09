const assert = require('node:assert/strict');
const path = require('node:path');

const pluginNames = ['module', 'function', 'double', 'value'];
const pluginScopes = 'BGAAA,BHAHEC,DG,CCB,CBA';

const getMap = content => ({
	mappings: 'AAAA',
	names: pluginNames,
	scopes: [pluginScopes],
	sources: ['shared.ts'],
	sourcesContent: [content],
	version: 3
});

module.exports = defineTest({
	description:
		'does not attribute scopes to a source that two modules map the same file to with a load map',
	formats: ['es'],
	options: {
		plugins: [
			{
				name: 'shared-source',
				resolveId(source) {
					return source === './a.js' || source === './b.js' ? source.slice(2) : null;
				},
				load(id) {
					if (id.endsWith('a.js') || id.endsWith('b.js')) {
						const name = path.basename(id, '.js');
						return { code: `console.log('${name}');\n`, map: getMap('shared content') };
					}
					return null;
				}
			}
		]
	},
	test(code, map) {
		const sharedIndex = map.sources.findIndex(source => source.endsWith('shared.ts'));
		assert.notEqual(sharedIndex, -1, 'the shared source is part of the bundle');
		assert.equal(map.scopes[sharedIndex], null, 'the shared source has no scopes');
		const mainIndex = map.sources.findIndex(source => source.endsWith('main.js'));
		assert.notEqual(
			map.scopes[mainIndex],
			null,
			'the module without a plugin map keeps its scopes'
		);
	}
});
