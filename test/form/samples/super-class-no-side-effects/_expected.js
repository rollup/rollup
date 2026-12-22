const win = typeof window !== 'undefined' ? window : {};
const ExternalElement = win.HTMLElement || class {};

class MyClass extends ExternalElement {
	constructor() {
    super();
		console.log('MyClassExtendsExternalClass');
	}
}

console.log('main');
