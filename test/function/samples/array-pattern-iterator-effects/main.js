const values = [10, 20, 30].values();
const [,] = values;
assert.equal(values.next().value, 20);

let position = 0;
const cursor = {
	[Symbol.iterator]() {
		return this;
	},
	next() {
		return { value: ++position, done: false };
	}
};
const [first, unused] = cursor;
assert.equal(first, 1);
assert.equal(cursor.next().value, 3);

const overridden = [];
overridden[Symbol.iterator] = () => cursor;
const [,] = overridden;
assert.equal(position, 4);

let closed = false;
const resource = {
	[Symbol.iterator]() {
		return {
			return() {
				closed = true;
				return {};
			}
		};
	}
};
const [] = resource;
assert.ok(closed);
