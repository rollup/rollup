const assert = require('node:assert/strict');

module.exports = defineTest({
	description: 'inlines the scopes of the chunk map',
	formats: ['es'],
	options: { output: { sourcemap: 'inline' } },
	test(code, map) {
		const [, base64Payload] = code.split('base64,');
		const inlineMap = JSON.parse(Buffer.from(base64Payload, 'base64').toString('utf8'));
		assert.deepEqual(inlineMap, JSON.parse(map.toString()));
		assert.ok(inlineMap.scopes);
	}
});
