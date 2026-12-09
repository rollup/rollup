{
	assert.ok(true);
}

if (typeof parseInt === 'function' ?? 'a' === 'a') {
	assert.ok(true);
}

!(unknownGlobal ? 'asdf' : true);

unknownGlobal ? 0 : false;

!(unknownGlobal ? 'a' === 'a' : true);
