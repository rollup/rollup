import * as namespace from './values.js';

class ExtendsNumber extends 42 {}

class ExtendsSymbol extends Symbol('symbol') {}

class ExtendsSymbolFor extends Symbol.for('symbol') {}

class ExtendsSymbolKeyFor extends Symbol.keyFor(Symbol.for('symbol')) {}

class ExtendsStringCall extends String(42) {}

class ExtendsNumberCall extends Number('42') {}

class ExtendsBooleanCall extends Boolean(1) {}

class ExtendsRegExp extends /regex/ {}

class ExtendsTemplate extends `template` {}

class ExtendsTemplateWithExpression extends `a${'b'}` {}

class ExtendsSequence extends (0, 42) {}

class ExtendsNewObject extends new Object() {}

const nonConstructor = {};
class ExtendsObject extends nonConstructor {}

const arrowFunction = () => {};
class ExtendsArrowFunction extends arrowFunction {}

async function asyncFunction() {}
class ExtendsAsyncFunction extends asyncFunction {}

function* generatorFunction() {}
class ExtendsGeneratorFunction extends generatorFunction {}

class ExtendsNull extends null {}

class Base {}
class Derived extends Base {}

function FunctionSuperClass() {}
class ExtendsFunction extends FunctionSuperClass {}

class ExtendsUnknown extends unknownValue {}

class ExtendsConditionalPrimitive extends (unknownValue ? 42 : 'text') {}

class ExtendsConditionalObject extends (unknownValue ? {} : []) {}

class ExtendsConditionalMixed extends (unknownValue ? 42 : {}) {}

class ExtendsConditionalUnknown extends (unknownValue ? otherUnknownValue : 42) {}

class ExtendsKnownConditional extends (true ? 42 : {}) {}

class ExtendsLogicalPrimitive extends ((unknownValue ? 42 : 43) || 'text') {}

class ExtendsLogicalObject extends ((unknownValue ? {} : []) || {}) {}

class ExtendsLogicalMixed extends ((unknownValue ? 42 : 43) || {}) {}

class ExtendsLogicalUnknown extends (unknownValue || 42) {}

class ExtendsKnownLogical extends (null ?? 42) {}

const holder = { number: 42, object: {}, nested: { number: 43 } };
class ExtendsMemberNumber extends holder.number {}

class ExtendsMemberObject extends holder.object {}

class ExtendsMemberNested extends holder.nested.number {}

class ExtendsMemberMissing extends holder.missing {}

class ExtendsMemberMissingNested extends holder.missing.nested {}

const arrayHolder = [42];
class ExtendsArrayElement extends arrayHolder[0] {}

const { destructured } = { destructured: 42 };
class ExtendsDestructured extends destructured {}

let reassigned = 42;
reassigned = 43;
class ExtendsReassigned extends reassigned {}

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

class ComputedConstructorKey {
	[Base]() {}
}

class ComputedStringKey {
	['method']() {}
}

class ComputedSymbolKey {
	[Symbol.iterator]() {}
}

class ExtendsUndefined extends undefined {}

class ExtendsLiteralMember extends 'text'.length {}

class ExtendsDynamicMember extends holder[unknownValue] {}

class ExtendsGlobalMember extends Symbol.iterator {}

returnsNumber.extra = 42;
class ExtendsFunctionExtra extends returnsNumber.extra {}

const emptyObject = {};
class ExtendsEmptyMissing extends emptyObject.missing {}

class ExtendsEmptyMissingDeep extends emptyObject.missing.deep {}

class ExtendsLogicalCallUnknown extends (unknownFunction() && 42) {}

const mutatedConditional = { value: unknownValue ? 42 : 43 };
mutatedConditional.value = 44;
class ExtendsMutatedConditional extends mutatedConditional.value {}

const mutatedLogical = { value: (unknownValue ? 42 : 43) || 'text' };
mutatedLogical.value = 'other';
class ExtendsMutatedLogical extends mutatedLogical.value {}

class ExtendsNewStringValue extends new String('text').valueOf() {}

function returnsNull() {
	return null;
}
class ExtendsNullCall extends returnsNull() {}

class ExtendsPrototype extends Base.prototype {}

class ExtendsNamespaceNumber extends namespace.namespaceNumber {}

class ExtendsNamespaceNull extends namespace.namespaceNull {}

class ExtendsNamespaceMissing extends namespace.missing {}

class EmptyClass {}
class ExtendsClassMissing extends EmptyClass.missing {}

class ExtendsClassMissingDeep extends EmptyClass.missing.deep {}

function emptyFunction() {}
class ExtendsFunctionMissing extends emptyFunction.missing {}

class ExtendsObjectLiteralMissing extends ({}).missing {}

class ExtendsArrayMissing extends [42].missing {}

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

function returnsClass() {
	return class {};
}
class ExtendsNewReturningClass extends new returnsClass() {}

const unknownKey = globalThis.unknownKey;
class ComputedUnknownKey {
	[unknownKey]() {}
}

const objectWithComputedKey = { [key]: 1 };

const { [key]: destructuredValue } = {};

class FunctionComputedKey {
	[function () {}]() {}
}

const objectWithFunctionKey = {
	get [function () {}]() {
		return 1;
	}
};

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

class ExtendsArray extends Array {}

class ExtendsError extends Error {}

class ExtendsProxy extends Proxy {}

class ExtendsIntlMember extends Intl.DateTimeFormat {}

class ExtendsCustomEvent extends CustomEvent {}

class ExtendsSymbolGlobal extends Symbol {}

class ExtendsBigIntGlobal extends BigInt {}

class ExtendsParseInt extends parseInt {}

class ExtendsMathMax extends Math.max {}

class ExtendsObjectPrototype extends Object.prototype {}

class ExtendsNewBoolean extends new Boolean(true) {}

class ExtendsSetTimeout extends setTimeout {}

class ExtendsConsoleLog extends console.log {}

class ExtendsObjectEntries extends Object.entries {}

class ExtendsObjectDefineProperty extends Object.defineProperty {}

class ExtendsArrayFrom extends Array.from {}

class ExtendsPromiseResolve extends Promise.resolve {}

class ExtendsPromiseAll extends Promise.all {}

class ExtendsObjectCreate extends Object.create {}

class ExtendsGetOwnPropertyDescriptor extends Object.getOwnPropertyDescriptor {}

class ExtendsSupportedLocalesOf extends Intl.DateTimeFormat.supportedLocalesOf {}

class ExtendsObjectToString extends ({}).toString {}

function functionKey() {}
functionKey.toString = () => {
	console.log('function key');
	return 'method';
};
class FunctionKeyWithToString {
	[functionKey]() {}
}

class ClassKeyBase {
	static toString() {
		console.log('class key');
		return 'method';
	}
}
class ClassKeyWithToString {
	[ClassKeyBase]() {}
}

class SafeComputedKeys {
	[null]() {}
	[undefined]() {}
	[42]() {}
	[true]() {}
	[1n]() {}
	[Symbol.keyFor(Symbol.for('symbol'))]() {}
}

export function extendsParameter(Base) {
	class ExtendsParameter extends Base {}
	return 1;
}

export function extendsConditionalParameter(flag) {
	class ExtendsConditionalParameter extends (flag ? 42 : 'text') {}
	return 1;
}

class OtherBase {}

export function extendsConditionalConstructors(flag) {
	class ExtendsConditionalConstructors extends (flag ? Base : OtherBase) {}
	return 1;
}

export function computedKeyParameter(key) {
	class ComputedKeyParameter {
		[key]() {}
	}
	return 1;
}

export function computedFieldKeyParameter(key) {
	class ComputedFieldKeyParameter {
		[key] = 1;
	}
	return 1;
}

export function objectComputedKeyParameter(key) {
	const objectWithParameterKey = { [key]: 1 };
	return 1;
}

export function conditionalComputedKeyParameter(flag) {
	class ConditionalComputedKeyParameter {
		[flag
			? 'method'
			: {
					toString() {
						console.log('conditional key');
						return 'method';
					}
				}]() {}
	}
	return 1;
}

export function extendsLogicalConstructors() {
	class ExtendsLogicalConstructors extends (Base || OtherBase) {}
	return 1;
}

export function conditionalSymbolKeyParameter(flag) {
	class ConditionalSymbolKeyParameter {
		[flag ? Symbol.iterator : Symbol.for('symbol')]() {}
	}
	return 1;
}

export function conditionalPrimitiveKeyParameter(flag) {
	class ConditionalPrimitiveKeyParameter {
		[flag ? 'method' : '']() {}
	}
	return 1;
}
