const { [globalThis.unknown]: isAlsoKept } = { foo: 'bar' };
const { [globalThis.unknown()]: isKept } = {};
