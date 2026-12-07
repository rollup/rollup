const assert = require('node:assert/strict');

module.exports = defineTest({
	description:
		'warns about an unused import of a missing export instead of throwing while generating source maps',
	options: { output: { sourcemap: true } },
	warnings(warnings) {
		assert.deepStrictEqual(
			warnings.map(({ code }) => code),
			['MISSING_EXPORT']
		);
	}
});
