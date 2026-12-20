import first from './first.js';
import compositeString from 'forward-composite-string' with { type: 'custom' };
import compositeObject from 'forward-composite-object' with { type: 'custom' };
import rawIdWorkaround from 'forward-raw-id-workaround' with { type: 'custom' };
import staleRawId from 'forward-stale-raw-id' with { type: 'custom' };
import thisResolve from 'forward-this-resolve' with { type: 'custom' };

assert.equal(first, 'data');
assert.equal(compositeString, 'data');
assert.equal(compositeObject, 'data');
assert.equal(rawIdWorkaround, 'data');
assert.equal(staleRawId, 'proxied data');
assert.equal(thisResolve, 'data');
