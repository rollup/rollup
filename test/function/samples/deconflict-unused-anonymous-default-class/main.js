import './assert.js';
import { effects } from './dep.js';

const dep = 'main';

assert.strictEqual(dep, 'main');
assert.deepStrictEqual(effects, ['dep', 'assert']);
