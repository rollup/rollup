import * as ns from './index';

assert.ok(ns.foo, 'foo');
assert.ok(ns.bar, 'bar');

// effects in reexporters without side effects are ignored
assert.equal(global.indexEffect, undefined, 'indexEffect');

// effects in reexporters of unused exports are ignored
assert.equal(global.unusedEffect, undefined, 'unusedEffect');

// effects in reexporters with side effects are retained
assert.ok(global.reexportEffect, 'reexportEffect');
assert.ok(global.exportAllEffect, 'exportAllEffect');

// cleanup
delete global.reexportEffect;
delete global.exportAllEffect;
