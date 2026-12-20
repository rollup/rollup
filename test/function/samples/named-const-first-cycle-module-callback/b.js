import { inspect } from './c.js';

assert.throws(inspect, ReferenceError);

export const value = { flag: true };
