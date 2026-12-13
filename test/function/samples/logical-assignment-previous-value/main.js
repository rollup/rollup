const config = { options: { debug: true } };
const options = (config.options ??= {});
assert.strictEqual(options.debug, true);

const state = { cache: { size: 1 } };
assert.deepStrictEqual((state.cache ||= {}), { size: 1 });

let current = { id: 1 };
assert.strictEqual((current ||= {}).id, 1);

const service = { handler: { run: () => 'ran' } };
assert.strictEqual((service.handler ??= {}).run(), 'ran');

let wasRead = false;
const lazy = {
	value: {
		get flag() {
			wasRead = true;
			return true;
		}
	}
};
(lazy.value ??= {}).flag;
assert.ok(wasRead);
