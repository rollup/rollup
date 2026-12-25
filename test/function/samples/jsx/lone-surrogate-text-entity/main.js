const children = <p>a&#xD800;b</p>;

assert.strictEqual(children[0], 'a\uD800b');
