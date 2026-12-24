const classConfig = { debug: false };
class ClassConfig {
	constructor() {
		return classConfig;
	}
}
new ClassConfig().debug = true;
assert.ok(classConfig.debug ? true : false, 'class');

const functionConfig = { debug: false };
function FunctionConfig() {
	return functionConfig;
}
const functionInstance = new FunctionConfig();
functionInstance.debug = true;
assert.ok(functionConfig.debug ? true : false, 'function');

const inheritedConfig = { debug: false };
class BaseConfig {
	constructor() {
		return inheritedConfig;
	}
}
class InheritedConfig extends BaseConfig {}
new InheritedConfig().debug = true;
assert.ok(inheritedConfig.debug ? true : false, 'inherited constructor');

const conditionalConfig = { debug: false };
class ConditionalConfig {
	constructor(isShared) {
		if (isShared) return conditionalConfig;
	}
}
new ConditionalConfig(true).debug = true;
assert.ok(conditionalConfig.debug ? true : false, 'conditional return');

const methodConfig = {
	debug: false,
	enable() {
		this.debug = true;
	}
};
class MethodConfig {
	constructor() {
		return methodConfig;
	}
}
new MethodConfig().enable();
assert.ok(methodConfig.debug ? true : false, 'method call');
