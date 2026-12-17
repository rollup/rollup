const assert = require('node:assert/strict');
const path = require('node:path');

const ID_MAIN = path.join(__dirname, 'main.js');
const ID_FIRST = path.join(__dirname, 'first.js');
const ID_EXPRESSION_FIRST = path.join(__dirname, 'expression-first.js');
const ID_DATA = path.join(__dirname, 'data.js');
const ID_EXPRESSION_DATA = path.join(__dirname, 'expression-data.js');
const ENCODED_CUSTOM_ATTRIBUTES = encodeURIComponent('{"type":"custom"}');
const ID_DATA_WITH_ATTRIBUTES = `${ID_DATA}?attributes=${ENCODED_CUSTOM_ATTRIBUTES}`;
const ID_EXPRESSION_DATA_WITH_ATTRIBUTES = `${ID_EXPRESSION_DATA}?attributes=${ENCODED_CUSTOM_ATTRIBUTES}`;
const REPLACEMENT = `replacement?attributes=${ENCODED_CUSTOM_ATTRIBUTES}`;

module.exports = defineTest({
	description:
		'normalizes composite ids forwarded from resolveDynamicImport and leaves expression strings untouched',
	options: {
		plugins: [
			{
				name: 'test',
				async resolveDynamicImport(specifier) {
					if (specifier === 'forward-dynamic') {
						return getResolvedImport(this, ID_FIRST);
					}
					if (specifier === 'forward-dynamic-composite') {
						return (await getResolvedImport(this, ID_FIRST)).id;
					}
					if (typeof specifier !== 'string') {
						if (specifier.type === 'Identifier') {
							return getResolvedImport(this, ID_EXPRESSION_FIRST);
						}
						return JSON.stringify(REPLACEMENT);
					}
				},
				load(id, { attributes, rawId }) {
					if (rawId === ID_DATA) {
						assert.equal(id, ID_DATA_WITH_ATTRIBUTES);
						assert.deepEqual(attributes, { type: 'custom' });
					} else if (rawId === ID_EXPRESSION_DATA) {
						assert.equal(id, ID_EXPRESSION_DATA_WITH_ATTRIBUTES);
						assert.deepEqual(attributes, { type: 'custom' });
					}
				},
				buildEnd() {
					assert.deepEqual([...this.getModuleIds()].filter(id => id.includes('data.js')).sort(), [
						ID_DATA_WITH_ATTRIBUTES,
						ID_EXPRESSION_DATA_WITH_ATTRIBUTES
					]);
					const dynamicResolutions = this.getModuleInfo(ID_MAIN).dynamicallyImportedIdResolutions;
					assert.deepEqual(
						dynamicResolutions.map(({ attributes, id, rawId }) => ({ attributes, id, rawId })),
						[
							{
								attributes: { type: 'custom' },
								id: ID_DATA_WITH_ATTRIBUTES,
								rawId: ID_DATA
							},
							{
								attributes: { type: 'custom' },
								id: ID_DATA_WITH_ATTRIBUTES,
								rawId: ID_DATA
							},
							{
								attributes: { type: 'custom' },
								id: ID_EXPRESSION_DATA_WITH_ATTRIBUTES,
								rawId: ID_EXPRESSION_DATA
							}
						]
					);
				}
			}
		]
	},
	exports: async exports => {
		assert.equal(await exports.loadString(), 'data');
		assert.equal(await exports.loadStringComposite(), 'data');
		assert.equal(await exports.loadExpressionObject('ignored'), 'expression-data');
	},
	code(output) {
		const code = typeof output === 'string' ? output : Object.values(output).join('\n');
		assert.ok(code.includes(REPLACEMENT));
	}
});

async function getResolvedImport(context, id) {
	const {
		importedIdResolutions: [resolution]
	} = await context.load({ id, resolveDependencies: true });
	return resolution;
}
