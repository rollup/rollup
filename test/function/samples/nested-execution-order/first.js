import './outer.js';

assert.deepEqual(effects, ['b', 'a', 'inner', 'outer']);
