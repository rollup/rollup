import { shared } from './reexport.js';
import * as ns from './reexport.js';

assert.strictEqual(shared, 'first');
assert.strictEqual(ns.shared, 'first');
