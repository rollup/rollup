const namespaceNumber = 42;

var namespace = /*#__PURE__*/Object.freeze({
	__proto__: null,
	namespaceNumber: namespaceNumber
});

class ExtendsNumber extends 42 {}

class ExtendsSymbol extends Symbol('symbol') {}

class ExtendsSymbolFor extends Symbol.for('symbol') {}

class ExtendsStringCall extends String(42) {}

class ExtendsNumberCall extends Number('42') {}

class ExtendsBooleanCall extends Boolean(1) {}

class ExtendsRegExp extends /regex/ {}

class ExtendsTemplate extends `template` {}

class ExtendsTemplateWithExpression extends `a${'b'}` {}

class ExtendsSequence extends (42) {}

const nonConstructor = {};
class ExtendsObject extends nonConstructor {}

const arrowFunction = () => {};
class ExtendsArrowFunction extends arrowFunction {}

async function asyncFunction() {}
class ExtendsAsyncFunction extends asyncFunction {}

function* generatorFunction() {}
class ExtendsGeneratorFunction extends generatorFunction {}

class Base {}

class ExtendsUnknown extends unknownValue {}

class ExtendsConditionalPrimitive extends (unknownValue ? 42 : 'text') {}

class ExtendsConditionalObject extends (unknownValue ? {} : []) {}

class ExtendsConditionalMixed extends (unknownValue ? 42 : {}) {}

class ExtendsConditionalUnknown extends (unknownValue ? otherUnknownValue : 42) {}

class ExtendsKnownConditional extends (42 ) {}

class ExtendsLogicalPrimitive extends ((unknownValue ? 42 : 43)) {}

class ExtendsLogicalObject extends ((unknownValue ? {} : []) || {}) {}

class ExtendsLogicalMixed extends ((unknownValue ? 42 : 43)) {}

class ExtendsLogicalUnknown extends (unknownValue || 42) {}

class ExtendsKnownLogical extends (42) {}

const holder = { number: 42, object: {}, nested: { number: 43 } };
class ExtendsMemberNumber extends holder.number {}

class ExtendsMemberObject extends holder.object {}

class ExtendsMemberNested extends holder.nested.number {}

class ExtendsMemberMissingNested extends holder.missing.nested {}

const arrayHolder = [42];
class ExtendsArrayElement extends arrayHolder[0] {}

const { destructured } = { destructured: 42 };
class ExtendsDestructured extends destructured {}

function returnsNumber() {
	return 42;
}
class ExtendsCallResult extends returnsNumber() {}

class ExtendsUnknownCall extends unknownFunction() {}

class WithStaticMembers {
	static number = 42;
	static empty;
	static method() {}
}
class ExtendsStaticNumber extends WithStaticMembers.number {}

class ExtendsStaticEmpty extends WithStaticMembers.empty {}

class ExtendsStaticMethod extends WithStaticMembers.method {}

const key = {
	toString() {
		console.log('key');
		return 'method';
	}
};
class ComputedKey {
	[key]() {}
}

class ComputedFieldKey {
	[key] = 1;
}

class ExtendsUndefined extends undefined {}

class ExtendsDynamicMember extends holder[unknownValue] {}

class ExtendsGlobalMember extends Symbol.iterator {}

returnsNumber.extra = 42;

const emptyObject = {};

class ExtendsEmptyMissingDeep extends emptyObject.missing.deep {}

class ExtendsLogicalCallUnknown extends (unknownFunction() && 42) {}

({ value: unknownValue ? 42 : 43 });

({ value: (unknownValue ? 42 : 43) });

class ExtendsNewStringValue extends new String('text').valueOf() {}

class ExtendsPrototype extends Base.prototype {}

class ExtendsNamespaceNumber extends namespaceNumber {}

class ExtendsNamespaceMissing extends undefined {}

class EmptyClass {}

class ExtendsClassMissingDeep extends EmptyClass.missing.deep {}

class ExtendsNewNumberValue extends new Number(42).valueOf() {}

const newBoolean = new Boolean(true);
class ExtendsNewBooleanValue extends newBoolean.valueOf() {}

class ExtendsBigInt extends 1n {}

class ExtendsNamespace extends namespace {}

const objectWithMethod = {
	method() {}
};
class ExtendsObjectMethod extends objectWithMethod.method {}

const objectWithGetter = {
	get value() {
		return 42;
	}
};
class ExtendsGetterValue extends objectWithGetter.value {}

({ [key]: 1 });

const { [key]: destructuredValue } = {};

class ExtendsBooleanCallMember extends Boolean(unknownValue).member {}

class ExtendsNumberCallMember extends Number(unknownValue).member {}

class ExtendsStringCallMember extends String(unknownValue).member {}

class ExtendsSymbolCallMember extends Symbol(unknownValue).member {}

class ExtendsTemplateMember extends `a${unknownValue}`.member {}

class ExtendsStaticEmptyMember extends WithStaticMembers.empty.member {}

if (parseInt('42')) {
	console.log('parsed');
}

if (new Boolean(true)) {
	console.log('new boolean');
}

console.log('retained');
