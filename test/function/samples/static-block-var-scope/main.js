import { value as importedValue } from './dependency.js';

const shadowed = 'outer';

class MethodShadowing {
	static {
		var shadowed = 'static block';
		this.seenInStaticBlock = shadowed;
	}

	method() {
		return shadowed;
	}
}

class ImportShadowing {
	static {
		var importedValue = 'static block';
		this.seenInStaticBlock = importedValue;
	}

	method() {
		return importedValue;
	}
}

assert.strictEqual(new MethodShadowing().method(), 'outer');
assert.strictEqual(MethodShadowing.seenInStaticBlock, 'static block');
assert.strictEqual(new ImportShadowing().method(), 'imported');
assert.strictEqual(ImportShadowing.seenInStaticBlock, 'static block');
