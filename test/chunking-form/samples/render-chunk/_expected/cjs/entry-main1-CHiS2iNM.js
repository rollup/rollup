'use strict';

var dep2 = require('./chunk-dep2-NdAtWGoW.js');

var _isNode = typeof document === 'undefined' || (typeof module === 'object' && module !== null && typeof module.require === 'function');
var num = 1;
console.log('referenced asset', (_isNode ? require('u' + 'rl').pathToFileURL(__dirname + '/asset-test-C4X7hChn').href : new URL('asset-test-C4X7hChn', document.currentScript && document.currentScript.tagName.toUpperCase() === 'SCRIPT' && document.currentScript.src || document.baseURI).href));

console.log(num + dep2.num);
console.log('referenced asset', (_isNode ? require('u' + 'rl').pathToFileURL(__dirname + '/asset-test-C4X7hChn').href : new URL('asset-test-C4X7hChn', document.currentScript && document.currentScript.tagName.toUpperCase() === 'SCRIPT' && document.currentScript.src || document.baseURI).href));
console.log({
  "exports": [],
  "facadeModuleAttributes": {},
  "facadeModuleId": "**/main1.js",
  "facadeModuleRawId": "**/main1.js",
  "isDynamicEntry": false,
  "isEntry": true,
  "isImplicitEntry": false,
  "moduleIds": [
    "**/dep1.js",
    "**/main1.js"
  ],
  "name": "main1",
  "type": "chunk",
  "dynamicImports": [],
  "fileName": "entry-main1-CHiS2iNM.js",
  "implicitlyLoadedBefore": [],
  "importedBindings": {
    "chunk-dep2-NdAtWGoW.js": [
      "num"
    ]
  },
  "imports": [
    "chunk-dep2-NdAtWGoW.js"
  ],
  "modules": {
    "**/dep1.js": {
      "attributes": {},
      "code": "var num = 1;\nconsole.log('referenced asset', (_isNode ? require('u' + 'rl').pathToFileURL(__dirname + '/asset-test-C4X7hChn').href : new URL('asset-test-C4X7hChn', document.currentScript && document.currentScript.tagName.toUpperCase() === 'SCRIPT' && document.currentScript.src || document.baseURI).href));",
      "originalLength": 19,
      "rawId": "**/dep1.js",
      "removedExports": [],
      "renderedExports": [
        "num"
      ],
      "renderedLength": 306
    },
    "**/main1.js": {
      "attributes": {},
      "code": "console.log(num + dep2.num);\nconsole.log('referenced asset', (_isNode ? require('u' + 'rl').pathToFileURL(__dirname + '/asset-test-C4X7hChn').href : new URL('asset-test-C4X7hChn', document.currentScript && document.currentScript.tagName.toUpperCase() === 'SCRIPT' && document.currentScript.src || document.baseURI).href));",
      "originalLength": 102,
      "rawId": "**/main1.js",
      "removedExports": [],
      "renderedExports": [],
      "renderedLength": 322
    }
  },
  "referencedFiles": [
    "asset-test-C4X7hChn"
  ]
});
console.log('all chunks', ["entry-main1-CHiS2iNM.js","entry-main2-CEgOpbrL.js","chunk-dep2-NdAtWGoW.js"])
console.log('referenced asset in renderChunk', 'asset-test-C4X7hChn');
