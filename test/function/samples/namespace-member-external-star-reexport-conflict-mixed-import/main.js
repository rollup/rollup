import * as ns from './reexport.js';
import { shared } from './reexport.js';

assert.strictEqual(ns.shared, 'first');
assert.strictEqual(shared, 'first');
