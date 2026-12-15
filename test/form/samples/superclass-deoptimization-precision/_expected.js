const obj = { Base: class {} };

class A extends obj.Base {
	static flag() {
		return false;
	}
}

globalThis.unknown(obj);
