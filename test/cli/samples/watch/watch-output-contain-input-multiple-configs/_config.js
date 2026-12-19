const { assertIncludes } = require('../../../../testHelpers.js');

module.exports = defineTest({
	description: 'checks later watch configs even if an earlier config allows input inside output',
	spawnArgs: ['-cw'],
	abortOnStderr(data) {
		return data.includes('waiting for changes');
	},
	error: () => true,
	stderr(stderr) {
		assertIncludes(
			stderr,
			'[!] RollupError: Invalid value for option "watch" - the input "src/main.js" is a subpath of the output "src".'
		);
	}
});
