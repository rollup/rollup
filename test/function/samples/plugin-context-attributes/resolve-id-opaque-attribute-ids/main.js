import nonString from 'opaque-0';
import unsorted from 'opaque-1';
import array from 'opaque-2';
import nonTerminal from 'opaque-3';
import empty from 'opaque-4';
import nullAttributes from 'opaque-5';
import malformed from 'opaque-6';
import badEncoding from 'opaque-7';

assert.equal(nonString, 'opaque');
assert.equal(unsorted, 'opaque');
assert.equal(array, 'opaque');
assert.equal(nonTerminal, 'opaque');
assert.equal(empty, 'opaque');
assert.equal(nullAttributes, 'opaque');
assert.equal(malformed, 'opaque');
assert.equal(badEncoding, 'opaque');

export const loadOpaqueDynamic = () => import('opaque-dynamic').then(module => module.default);
