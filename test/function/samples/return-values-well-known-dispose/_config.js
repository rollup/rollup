module.exports = defineTest({
	description: 'does not assume well-known dispose symbols are always truthy',
	context: {
		Symbol: { dispose: undefined }
	}
});
