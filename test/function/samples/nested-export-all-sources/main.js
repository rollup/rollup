import { fromCycle, fromNested, fromReexport } from './barrel.js';
import { fromExternal } from './nested-external-barrel.js';
import { fromSynthetic } from './nested-synthetic-barrel.js';

assert.equal(fromCycle, 'cycle');
assert.equal(fromExternal, 'external');
assert.equal(fromNested, 'nested');
assert.equal(fromReexport, 'reexport');
assert.equal(fromSynthetic, 'synthetic');
