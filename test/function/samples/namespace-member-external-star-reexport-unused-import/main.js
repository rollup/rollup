import { foo } from 'external';
import * as ns from './direct.js';

if (false) console.log(ns.foo);
assert.strictEqual(typeof ns, 'object');
