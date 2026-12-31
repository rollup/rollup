import { existing, missing as fromBarrel } from './barrel.js';
import { missing as fromSource } from './source.js';

assert.deepEqual([existing, fromSource, fromBarrel], [true, undefined, undefined]);
