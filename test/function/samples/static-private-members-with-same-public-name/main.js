const events = [];

class Logger {
	static #log(message) {
		events.push(message);
	}
	static log(message) {
		if (typeof message !== 'string') throw new TypeError('Expected a string');
		Logger.#log(message);
	}
}
Logger.log('called');
assert.deepStrictEqual(events, ['called']);

class Session {
	static get #token() {
		events.push('get');
	}
	static set #token(value) {
		events.push(value);
	}
	static token = '';
	static start() {
		Session.#token;
		Session.#token = 'set';
	}
}
Session.start();
assert.deepStrictEqual(events, ['called', 'get', 'set']);

class Flags {
	static enabled = false;
	static #enabled = true;
	static isEnabled() {
		return Flags.#enabled ? 'private' : 'public';
	}
}
assert.strictEqual(Flags.isEnabled(), 'private');
assert.strictEqual(Flags.undefined ? 'defined' : 'undefined', 'undefined');

const settings = { debug: false };
class Settings {
	static #settings = settings;
	static enableDebug() {
		Settings.#settings.debug = true;
	}
}
Settings.enableDebug();
assert.strictEqual(settings.debug ? 'debug' : 'quiet', 'debug');

class Counter {
	static #count = 0;
	constructor() {
		this.constructor.#count++;
	}
	static isUsed() {
		return Counter.#count ? 'used' : 'unused';
	}
}
new Counter();
assert.strictEqual(Counter.isUsed(), 'used');
