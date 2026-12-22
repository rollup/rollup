{
	assert.ok(true);
}

if (typeof parseInt === 'function' ?? 'a' === 'a') {
	assert.ok(true);
}

!(unknownGlobal ? 'asdf' : true);

unknownGlobal;

!(unknownGlobal ? 'a' === 'a' : true);
