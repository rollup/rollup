function fieldDecorator() {
	return () => class {};
}

class WithDecoratedField {
	@fieldDecorator static Base;
}

class ExtendsDecoratedField extends WithDecoratedField.Base {}

console.log('retained');
