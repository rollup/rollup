import { imported } from './dep.js';

assert.throws(() => {
	+1n;
}, TypeError);

assert.throws(() => void +1n, TypeError);

assert.throws(() => {
	typeof +1n;
}, TypeError);

const local = 2n;
const alias = imported;

assert.throws(() => {
	+local;
}, TypeError);

assert.throws(() => void +imported, TypeError);

assert.throws(() => {
	typeof +alias;
}, TypeError);
