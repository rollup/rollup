import { getVersion, version } from './other.js';
export { version } from './version.js';

assert.strictEqual(version, '1.0');
assert.strictEqual(getVersion(), '1.0');
