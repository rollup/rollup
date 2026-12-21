import constructorValue from 'constructor';
import toStringValue from 'toString';
import hasOwnPropertyValue from 'hasOwnProperty';
import protoValue from '__proto__';

assert.deepEqual(
	[constructorValue, toStringValue, hasOwnPropertyValue, protoValue],
	['constructor', 'toString', 'hasOwnProperty', '__proto__']
);
