import inherited from 'inherit-attributes' with { type: 'custom' };
import cleared from 'clear-attributes' with { type: 'custom' };
import set from 'set-attributes';
import overridden from 'override-attributes' with { type: 'ignored' };
import same from 'same-attributes' with { type: 'custom' };

assert.equal(inherited, 'inherited');
assert.equal(cleared, 'cleared');
assert.equal(set, 'set');
assert.equal(overridden, 'overridden');
assert.equal(same, 'same');
