define(['require', './chunk-dep2-DE9L6-Lo'], (function (require, dep2) { 'use strict';

	var num = 1;
	console.log('referenced asset', new URL(require.toUrl('./asset-test-C4X7hChn'), document.baseURI).href);

	console.log(num + dep2.num);
	console.log('referenced asset', new URL(require.toUrl('./asset-test-C4X7hChn'), document.baseURI).href);

}));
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
  "fileName": "entry-main1-xhNRD-fj.js",
  "implicitlyLoadedBefore": [],
  "importedBindings": {
    "chunk-dep2-DE9L6-Lo.js": [
      "num"
    ]
  },
  "imports": [
    "chunk-dep2-DE9L6-Lo.js"
  ],
  "modules": {
    "**/dep1.js": {
      "attributes": {},
      "code": "\tvar num = 1;\n\tconsole.log('referenced asset', new URL(require.toUrl('./asset-test-C4X7hChn'), document.baseURI).href);",
      "originalLength": 19,
      "rawId": "**/dep1.js",
      "removedExports": [],
      "renderedExports": [
        "num"
      ],
      "renderedLength": 117
    },
    "**/main1.js": {
      "attributes": {},
      "code": "\tconsole.log(num + dep2.num);\n\tconsole.log('referenced asset', new URL(require.toUrl('./asset-test-C4X7hChn'), document.baseURI).href);",
      "originalLength": 102,
      "rawId": "**/main1.js",
      "removedExports": [],
      "renderedExports": [],
      "renderedLength": 133
    }
  },
  "referencedFiles": [
    "asset-test-C4X7hChn"
  ]
});
console.log('all chunks', ["entry-main1-xhNRD-fj.js","entry-main2-BX7TG7G5.js","chunk-dep2-DE9L6-Lo.js"])
console.log('referenced asset in renderChunk', 'asset-test-C4X7hChn');
