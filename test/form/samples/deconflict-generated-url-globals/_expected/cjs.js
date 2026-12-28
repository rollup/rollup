'use strict';

var _documentCurrentScript = typeof document !== 'undefined' ? document.currentScript : null;
var _isNode = typeof document === 'undefined' || (typeof module === 'object' && module !== null && typeof module.require === 'function');
function assetUrl(URL$1, __dirname$1, location) {
	return [URL$1, __dirname$1, location, (_isNode ? require('u' + 'rl').pathToFileURL(__dirname + '/logo.svg').href : new URL('logo.svg', document.currentScript && document.currentScript.tagName.toUpperCase() === 'SCRIPT' && document.currentScript.src || document.baseURI).href)];
}

function moduleUrl(__filename$1, location) {
	return [__filename$1, location, (_isNode ? require('u' + 'rl').pathToFileURL(__filename).href : (_documentCurrentScript && _documentCurrentScript.tagName.toUpperCase() === 'SCRIPT' && _documentCurrentScript.src || new URL('cjs.js', document.baseURI).href))];
}

exports.assetUrl = assetUrl;
exports.moduleUrl = moduleUrl;
