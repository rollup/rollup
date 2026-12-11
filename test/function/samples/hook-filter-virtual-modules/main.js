import { otherValue } from '\0virtual:other';
import { value } from 'virtual:module';
import { name } from './regular.js';

assert.equal(name, 'regular');
assert.equal(value, 42);
assert.equal(otherValue, 43);

export default value;
