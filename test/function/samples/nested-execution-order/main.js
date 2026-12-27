import './inner.js';
import './outer.js';

assert.deepEqual(effects, ['a', 'b', 'inner', 'outer']);
