import data from './data.json' with { type: 'json' };

assert.deepEqual(data, { value: 42 });

export default data.value;
