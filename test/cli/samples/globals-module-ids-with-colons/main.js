import { resolve } from 'https://example.com/promises.js';
import { max } from 'virtual:mathematics';

assert.equal(max(1, 2, 3), 3);
assert.ok(resolve().then);
