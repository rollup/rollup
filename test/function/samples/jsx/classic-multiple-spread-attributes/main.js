const first = { id: 'first', title: 'first' };
const second = { lang: 'en', title: 'second' };
const third = { lang: 'de' };

assert.deepStrictEqual(<div {...first} {...second} />, {
	children: [],
	props: { id: 'first', lang: 'en', title: 'second' }
});

assert.deepStrictEqual(<div {...first} {...second} {...third} />, {
	children: [],
	props: { id: 'first', lang: 'de', title: 'second' }
});

assert.deepStrictEqual(
	<div {...first} {...second}>
		text
	</div>,
	{
		children: ['text'],
		props: { id: 'first', lang: 'en', title: 'second' }
	}
);

assert.deepStrictEqual(first, { id: 'first', title: 'first' });
