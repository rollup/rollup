const path = require('node:path');
const ID_MAIN = path.join(__dirname, 'main.js');
const ID_OTHER = path.join(__dirname, 'other.js');
const ID_VERSION = path.join(__dirname, 'version.js');

const getReexportWarning = (importer, reexporter) => ({
	code: 'CYCLIC_CROSS_CHUNK_REEXPORT',
	exporter: ID_VERSION,
	id: path.join(__dirname, importer),
	message: `Export "version" of module "version.js" was reexported through module "${reexporter}" while both modules are dependencies of each other and will end up in different chunks by current Rollup settings. This scenario is not well supported at the moment as it will produce a circular dependency between chunks and will likely lead to broken execution order.\nEither change the import in "${importer}" to point directly to the exporting module or do not use "output.preserveModules" to ensure these modules end up in the same chunk.`,
	reexporter: path.join(__dirname, reexporter)
});

module.exports = defineTest({
	description:
		'warns about modules in a cycle that import the same reexport from each other when preserving modules',
	options: {
		output: { preserveModules: true }
	},
	warnings: [
		{
			code: 'CIRCULAR_DEPENDENCY',
			ids: [ID_MAIN, ID_OTHER, ID_MAIN],
			message: 'Circular dependency: main.js -> other.js -> main.js'
		},
		{
			code: 'CIRCULAR_DEPENDENCY',
			ids: [ID_MAIN, ID_OTHER, ID_VERSION, ID_MAIN],
			message: 'Circular dependency: main.js -> other.js -> version.js -> main.js'
		},
		// The cycle is followed once for each import and once for the entry export
		getReexportWarning('other.js', 'main.js'),
		getReexportWarning('other.js', 'main.js'),
		getReexportWarning('other.js', 'main.js'),
		getReexportWarning('main.js', 'other.js'),
		getReexportWarning('main.js', 'other.js'),
		getReexportWarning('main.js', 'other.js')
	]
});
