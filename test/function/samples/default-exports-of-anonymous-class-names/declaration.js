export default class {
	static observedName = this.name;
	static {
		assert.strictEqual(this.name, 'default');
	}
}
