const getDefaults = () => ({ verbose: true });
const { verbose } = { ...getDefaults() };
if (!verbose) assert.fail('object spread');
