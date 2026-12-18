import { value } from './main.js';

assert.throws(() => value, ReferenceError);
