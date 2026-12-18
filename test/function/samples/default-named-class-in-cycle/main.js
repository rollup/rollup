import './importer.js';

export default class Value {}

assert.strictEqual(new Value().constructor.name, 'Value');
