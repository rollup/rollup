import * as ns from './index';
import { named } from './index';

assert.ok(ns.nested.foo, 'nested.foo');
assert.ok(named.bar, 'named.bar');

// effects in reexporters of unused namespaces are ignored
assert.equal(global.unusedEffect, undefined, 'unusedEffect');

// effects in reexporters of used namespaces are retained
assert.ok(global.nestedEffect, 'nestedEffect');
assert.ok(global.namedEffect, 'namedEffect');

// cleanup
delete global.nestedEffect;
delete global.namedEffect;
