const obj = { Base: class {} };

class A extends obj.Base {
	static flag() {
		return false;
	}
}

if (A.flag()) console.log('dead');

globalThis.unknown(obj);
