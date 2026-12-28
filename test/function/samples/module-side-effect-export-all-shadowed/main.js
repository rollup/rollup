import { foo } from './index';

assert.ok(foo, 'foo');

// "foo" does not come from this module
assert.equal(global.externalEffect, undefined, 'externalEffect');
