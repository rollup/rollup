const assert = require('node:assert/strict');
const path = require('node:path');
const { decodeScopes } = require('../../../helpers/decodedScopes.js');

module.exports = defineTest({
	description: 'keeps the scopes of each source when source paths are transformed and ignored',
	formats: ['es'],
	options: {
		output: {
			sourcemapIgnoreList: relativeSourcePath => relativeSourcePath.endsWith('other.js'),
			sourcemapPathTransform: relativeSourcePath =>
				`src/${relativeSourcePath.replace(`..${path.sep}`, '')}`
		}
	},
	test(code, map) {
		const { originalScopes } = decodeScopes(map);
		assert.deepEqual(map.sources, ['src/other.js', 'src/main.js']);
		assert.deepEqual(map.x_google_ignoreList, [map.sources.indexOf('src/other.js')]);
		// Transforming the paths must not lose the scope trees of the sources.
		assert.equal(originalScopes.length, map.sources.length);
		assert.ok(originalScopes.every(Boolean));
	}
});
