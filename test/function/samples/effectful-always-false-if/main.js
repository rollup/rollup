const effects = [];

function effect(name, result) {
	effects.push(name);
	return result;
}

if ((effect('or'), 0) || false) assert.fail();
if ((effect('nullish'), null) ?? false) assert.fail();

function checkNested(someGlobal) {
	if (effect('nested', true) && someGlobal && false) assert.fail();
	if (effect('short circuit', false) && (effect('unreached'), false)) assert.fail();
	if (effect('left', true) && (effect('right'), false)) assert.fail();
}
checkNested(true);
checkNested(false);

let flag = false;
function checkFlag() {
	if (effect('flag', true) && flag) effect('body');
}
checkFlag();
flag = true;
checkFlag();

function checkElse(condition) {
	if (condition) effect('then');
	else if (effect('else') && false) assert.fail();
}
checkElse(true);
checkElse(false);

if (effect('hoisted') && false) {
	var hoisted = effect('unreached');
}
assert.strictEqual(hoisted, undefined);

assert.deepStrictEqual(effects, [
	'or',
	'nullish',
	'nested',
	'short circuit',
	'left',
	'right',
	'nested',
	'short circuit',
	'left',
	'right',
	'flag',
	'flag',
	'body',
	'then',
	'else',
	'hoisted'
]);
