module.exports = defineTest({
	description: 'only keeps unused coercion of known Symbols under the safest preset',
	options: { treeshake: 'safest' }
});
