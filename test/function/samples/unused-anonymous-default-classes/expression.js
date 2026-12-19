export const effects = [];

export default (class {
	static {
		effects.push(this.name);
	}
});
