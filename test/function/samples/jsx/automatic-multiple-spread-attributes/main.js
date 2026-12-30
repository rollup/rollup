const first = { id: 'first', title: 'first' };
const second = { lang: 'en', title: 'second' };
const third = { lang: 'de' };

assert.deepStrictEqual(<div {...first} {...second} />, {
	key: undefined,
	props: { id: 'first', lang: 'en', title: 'second' }
});

assert.deepStrictEqual(<div {...first} {...second} {...third} />, {
	key: undefined,
	props: { id: 'first', lang: 'de', title: 'second' }
});

assert.deepStrictEqual(<div key="key" {...first} {...second} />, {
	key: 'key',
	props: { id: 'first', lang: 'en', title: 'second' }
});

assert.deepStrictEqual(first, { id: 'first', title: 'first' });
