# rollup changelog

## 5.2.1

_2026-12-22_

### Bug Fixes

- Keep unnamed CLI inputs whose alias collides with another input (#6789)
- Prevent line breaks in block comments from changing tree-shaken expressions (#6796)
- Ensure entry chunks are presented in a deterministic order (#6799)
- Avoid invalid syntax in certain edge cases around delete and typeof operands (#6800)
- Do not bind this when a simplified callee is an optional chain (#6801)
- Resolve a shadowing issue with SystemJS (#6802)
- Keep exports of reassigned function and class declarations live (#6803)
- Fully include object properties accessed via destructuring (#6809)

### Pull Requests

- [#6785](https://github.com/rollup/rollup/pull/6785): Preserve binary operator errors on BigInt literal bindings (@Twiink, @xixi-box, @Alind1007, @kjhq)
- [#6789](https://github.com/rollup/rollup/pull/6789): Keep unnamed CLI inputs whose alias collides with another input (@josunghoon53)
- [#6796](https://github.com/rollup/rollup/pull/6796): Prevent line breaks in block comments from changing tree-shaken expressions (@rf-liu, @lukastaegert)
- [#6797](https://github.com/rollup/rollup/pull/6797): docs: explain the virtual module plugin example (@alphan3231, @lukastaegert)
- [#6798](https://github.com/rollup/rollup/pull/6798): Explain JSON parse errors from transitive imports (@Alind1007)
- [#6799](https://github.com/rollup/rollup/pull/6799): Return entry chunks in input order (@Alind1007)
- [#6800](https://github.com/rollup/rollup/pull/6800): Keep the meaning of simplified delete and typeof operands (@sohan-bhat)
- [#6801](https://github.com/rollup/rollup/pull/6801): Do not bind this when a simplified callee is an optional chain (@sohan-bhat)
- [#6802](https://github.com/rollup/rollup/pull/6802): Do not shadow SystemJS exports named v (@sohan-bhat)
- [#6803](https://github.com/rollup/rollup/pull/6803): Keep exports of reassigned function and class declarations live (@sohan-bhat)
- [#6804](https://github.com/rollup/rollup/pull/6804): Show how to investigate and report a slow build (@Alind1007)
- [#6809](https://github.com/rollup/rollup/pull/6809): Fully include object properties accessed via destructuring (@kjhq, @lukastaegert)

## 5.2.0

_2026-12-21_

### Features

- Allow detecting if the default `sanitizeFileName` implementation is used via a flag (#6791)

### Bug Fixes

- Resolve an issue when a transformer that is not the last returns an AST (#6786)
- Ignore inherited properties in `output.paths` and `output.globals` (#6788)
- Extend valid identifier check to support non-ASCII letters in the name of IIFE bundles (#6790)

### Pull Requests

- [#6786](https://github.com/rollup/rollup/pull/6786): Discard the previous AST when a transform returns a string (@avirenusurya, @lukastaegert)
- [#6787](https://github.com/rollup/rollup/pull/6787): Clarify how watch mode handles the cache option (@Alind1007, @lukastaegert)
- [#6788](https://github.com/rollup/rollup/pull/6788): Ignore inherited object properties when looking up output.paths and output.globals (@josunghoon53, @lukastaegert)
- [#6790](https://github.com/rollup/rollup/pull/6790): Allow non-ASCII letters in the name of iife bundles (@josunghoon53, @lukastaegert)
- [#6791](https://github.com/rollup/rollup/pull/6791): Mark the default sanitizeFileName implementation (@Zhanfg, @lukastaegert)
- [#6792](https://github.com/rollup/rollup/pull/6792): Document sharing assets across output formats (@Alind1007)
- [#6793](https://github.com/rollup/rollup/pull/6793): Explain browser entry resolution in the missing shims guide (@Alind1007)

## 5.1.0

_2026-12-19_

### Features

- Add CLI option to show watched file changes (#6754)

### Bug Fixes

- Use correct name `default` for default exported anonymous classes (#4377)
- Support directory names starting with `..` (#6764)
- Avoid invalid concatenated code when tree-shaking files with nonstandard line separators (#6783)
- Ensure all configs are properly validate when passing multiple configs (#6784)

### Pull Requests

- [#4377](https://github.com/rollup/rollup/pull/4377): test: handles default export of anonymous class with correct name #4324 (@dnalborczyk, @lukastaegert)
- [#6754](https://github.com/rollup/rollup/pull/6754): Show watched file changes with --watch.logFileEvents (@tanishqbaweja)
- [#6758](https://github.com/rollup/rollup/pull/6758): docs: add Socket badge to README (@jerodsanto, @lukastaegert)
- [#6764](https://github.com/rollup/rollup/pull/6764): Allow file name patterns in directories starting with two dots (@rafixbo, @lukastaegert)
- [#6783](https://github.com/rollup/rollup/pull/6783): Keep CR, LS and PS line terminators in front of removed statements (@rf-liu)
- [#6784](https://github.com/rollup/rollup/pull/6784): Validate each Rollup watch configuration independently (@avirenusurya, @lukastaegert)

## 5.0.4

_2026-12-18_

### Bug Fixes

- Ensure initialization errors in default exports in cycles are correctly detected (#6763)
- Always retain invalid BigInt binary expressions (#6769)

### Pull Requests

- [#6763](https://github.com/rollup/rollup/pull/6763): Preserve default export initialization in circular imports (@snoopuppy582, @lukastaegert)
- [#6769](https://github.com/rollup/rollup/pull/6769): Retain binary expressions on BigInt literals that always throw (@ynaamane, @lukastaegert)

## 5.0.3

_2026-12-18_

### Bug Fixes

- Ensure that updates on prototypes expose via `Object.getPrototypeOf` are observed in optimizations (#6752)
- Show all errors in `closeBundle` (#6757)
- Preserve side effects from coercing BigInt to numbers (#6759)
- Fix how multiple `--external` and `--global` command line options are merged (#6762)
- Resolve a crash when using object properties as template tags (#6767)

### Pull Requests

- [#6752](https://github.com/rollup/rollup/pull/6752): Deoptimize prototypes as Object.getPrototypeOf exposes them (@slaymed)
- [#6757](https://github.com/rollup/rollup/pull/6757): Preserve output errors when closeBundle fails (@Wilson1030, @lukastaegert)
- [#6759](https://github.com/rollup/rollup/pull/6759): Preserve unary plus errors for known BigInt bindings (@mradul-bansal, @lukastaegert)
- [#6762](https://github.com/rollup/rollup/pull/6762): Combine the values of repeated --external and --globals CLI flags (@josunghoon53, @lukastaegert)
- [#6767](https://github.com/rollup/rollup/pull/6767): Defer tagged template call interaction until after binding (@xixi-box, @lukastaegert)
- [#6768](https://github.com/rollup/rollup/pull/6768): docs: clarify Babel and CommonJS plugin order (@tanishqbaweja, @lukastaegert)
- [#6770](https://github.com/rollup/rollup/pull/6770): docs: clarify async transform hook typing (@tanishqbaweja, @lukastaegert)
- [#6771](https://github.com/rollup/rollup/pull/6771): docs: show multi-entry builds in the JavaScript API (@tanishqbaweja, @lukastaegert)
- [#6772](https://github.com/rollup/rollup/pull/6772): docs: list config CLI flags in --help output (@seunggabi)
- [#6773](https://github.com/rollup/rollup/pull/6773): Update dtolnay/rust-toolchain digest to e3de266 (@renovate[bot])
- [#6774](https://github.com/rollup/rollup/pull/6774): Update minor/patch updates (@renovate[bot], @lukastaegert)
- [#6775](https://github.com/rollup/rollup/pull/6775): Update dependency @inquirer/prompts to v10 (@renovate[bot])
- [#6776](https://github.com/rollup/rollup/pull/6776): Update dependency eslint-plugin-unicorn to v81 (@renovate[bot])
- [#6777](https://github.com/rollup/rollup/pull/6777): Update dependency esmock to v3 (@renovate[bot])
- [#6778](https://github.com/rollup/rollup/pull/6778): Lock file maintenance (@renovate[bot])
- [#6779](https://github.com/rollup/rollup/pull/6779): docs: auto-scroll active outline item into view (@IWANABETHATGUY)
- [#6781](https://github.com/rollup/rollup/pull/6781): ci: reduce CI job runtimes (experiment) (@lukastaegert)
- [#6782](https://github.com/rollup/rollup/pull/6782): Stabilize watch tests against duplicate change events (@lukastaegert)

## 5.0.2

_2026-12-17_

### Bug Fixes

- Avoid invalid code when using certain expression types that can be simplified as loop bodies (#6744)
- Ensure reexport-only chunks still receive correct sourcemaps (#6749)
- Ensure side effects when mutating Proxies are preserved (#6751)

### Pull Requests

- [#6744](https://github.com/rollup/rollup/pull/6744): Insert a space after do when the loop body starts with a simplified expression (@ynaamane)
- [#6749](https://github.com/rollup/rollup/pull/6749): Fix sourcemaps for preserved ES modules without a body (@azizu06, @lukastaegert)
- [#6751](https://github.com/rollup/rollup/pull/6751): Deoptimize all Proxy arguments as the proxy exposes them (@slaymed)
- [#6755](https://github.com/rollup/rollup/pull/6755): Fix the in-memory file system example in the browser guide (@Alind1007, @lukastaegert)
- [#6765](https://github.com/rollup/rollup/pull/6765): docs: fix links to source files that point to a non-existent main branch (@alicodezx, @lukastaegert)

## 5.0.1

_2026-12-17_

### Bug Fixes

- Remove accidentally included native artifacts from the JavaScript package (#6760)

### Pull Requests

- [#6760](https://github.com/rollup/rollup/pull/6760): Keep native binaries out of published packages (@lukastaegert)

## 5.0.0

_2026-10-02_

### BREAKING CHANGES

See the [migration guide](https://rollupjs.org/migration/) for upgrade instructions.

#### General Changes

##### Node.js Runtime

- The minimal required Node version is now 22.22.0, as the chokidar v6 bundled into Rollup for watch mode requires this version (#6532, #6557, #6599)

##### TypeScript

- The TypeScript types of the Node build now reference Node's `Buffer` type, so TypeScript users need `@types/node` installed; the types of the browser build use `Uint8Array` instead (#6257)

##### Manual Chunks

- Manual chunks no longer absorb the full transitive dependency subtree of their modules; depending on `output.onlyExplicitManualChunks`, they either behave like entry points that also contain all modules always loaded together with them, or contain exactly their assigned modules (#6533)
- Manual chunks none of whose modules are included in the bundle, e.g. because only a pure re-export barrel file was listed that all imports bypass, are no longer generated; Rollup now emits an `EMPTY_MANUAL_CHUNK` warning instead (#6533)
- `output.onlyExplicitManualChunks` now also applies to the object form of `output.manualChunks`, is no longer deprecated, and defaults to `false` for the object form and to `true` for the function form, so the function form no longer adds the dependencies of returned modules to the manual chunk by default (#6533)

##### Import Attributes

- Import attributes are now part of the module identity: importing the same module with different import attributes now creates separate module instances instead of triggering the `INCONSISTENT_IMPORT_ATTRIBUTES` warning, which has been removed (#6266)
- The `output.importAttributesKey` option now defaults to `"with"` instead of `"assert"`: the import attributes of external imports, re-exports and dynamic imports are rendered with the `with` keyword in the generated output regardless of the keyword used in the source; set `output.importAttributesKey: "assert"` to restore the old behavior (#6248)
- When Rollup transpiles or bundles the config file itself, e.g. when using `--configPlugin` or `--bundleConfigAsCjs`, the generated config uses the `with` keyword as well; use `--configImportAttributesKey assert` to restore the old behavior (#6248)
- The deprecated `output.externalImportAssertions` option has been removed; use `output.externalImportAttributes` instead (#6619)

##### Emitted Assets

- When the same source is emitted several times without a `fileName`, a function-based `output.assetFileNames` is now only called once per output instead of once per emission, and the `names` and `originalFileNames` properties of the deduplicated asset no longer contain duplicate entries (#6585)

##### File Operations

- `maxParallelFileOps` now limits how many file operations are performed in parallel via the `fs` option and `this.fs` instead of how many `load` hooks run in parallel; plugins are strongly encouraged to use `this.fs` for all file operations, as plugin file operations that bypass `this.fs`, e.g. by using `node:fs` directly, are no longer throttled and may exceed the operating system's limit for open files (#6586)

##### Watch Mode

- Watch mode no longer supports glob patterns as chokidar v4 removed glob support: glob patterns passed to `watch.chokidar` options such as `ignored` are now treated as literal paths (#5778)
- The `useFsEvents` option has been removed as chokidar v4 does not support the native macOS `fsevents` API anymore; use `backend: "polling"` instead if you run into issues with too many open files (#5778)
- The `disableGlobbing` option has been removed together with the glob support it disabled (#5778)
- The `ChokidarOptions` type now matches the options supported by chokidar v6, which means the `ignored` option is properly typed as a list of paths, regular expressions, match functions or `{ path, recursive }` objects instead of `any` (#5778)
- Invalid values for `watch.chokidar` options such as an unknown `backend` or non-positive polling intervals now throw a `TypeError` when the watcher is created instead of being silently ignored (#6599)

##### Caching

- The Rollup cache now stores the AST of each module as a binary buffer in the `astBuffer` property instead of a JSON representation in the `ast` property; caches created by Rollup 4 can no longer be read (#6257)
- `bundle.cache` is no longer purely JSON serializable as it contains typed arrays; storing it externally requires a serializer that supports typed arrays, e.g. `v8.serialize` (#6257)
- The `ModuleJSON` type has been replaced by the `CachedModule` type and the `TransformModuleJSON` type has been replaced by the `ModuleSource` type (#6257)

#### Plugin Interface Changes

##### Module Identity

- The `id` of a module with import attributes now encodes the attributes as a URL search parameter, e.g. `/src/data.json?attributes=%7B%22type%22%3A%22json%22%7D`; the id without the encoded attributes is available as the new `rawId` property of `ModuleInfo`; the `id` filter of `load`/`transform` hooks matches against `rawId`, but plugins that match on the id of a module in their handlers need to account for the encoded attributes, e.g. by using `rawId` instead (#6266, #6713)
- The `attributes` property has been moved from `ModuleOptions` to `ModuleInfo` (#6266)
- The `id` filter of the `load`, `transform` and `resolveId` hooks no longer matches virtual modules, i.e. ids that contain a `\0` character, like `createFilter` from `@rollup/pluginutils`; plugins that need to process virtual modules must drop the filter and check the id in the handler instead (#6736)

##### Hook Options

- The options of the `load` and `transform` hooks no longer contain the Vite-specific `ssr` property, which was never filled by Rollup (#6266)
- The `attributes` option of the `resolveImportMeta` and `resolveFileUrl` hooks has been renamed to `moduleAttributes` (#6266)
- The `importerAttributes` option of `this.resolve` has been deprecated in favor of the new `{ rawId, attributes }` importer form (#6266)
- Returning `attributes` from the `load` or `transform` hooks has been deprecated and now emits a warning (#6266)

##### AST Types

- The ASTs exposed by Rollup, e.g. in `this.parse()`, `moduleInfo.ast` or the `specifier` argument of `resolveDynamicImport`, are now typed with Rollup's own AST types instead of `estree` types (#5730)
- The `AstNode` type has been removed; use the types of the `ast` namespace, e.g. `ast.AstNode`, instead (#5730)
- JSX nodes are now strongly typed instead of `any` (#5730)
- The `ResolveIdResultWithoutNullValue` type has been removed (#5730)
- The annotation properties of AST nodes have been renamed from `_rollupAnnotations` to `annotations` and from `_rollupRemoved` to `invalidAnnotations` (#5730)
- The `cooked` property of a `TemplateElement` value is now `undefined` instead of `null` when there is no cooked value (#5730)
- The `phase` property of import declarations and dynamic imports is now always present at runtime with the value `undefined` when there is no import phase instead of being omitted (#5730)

##### Lazy and Binary ASTs

- `moduleInfo.ast` now returns a new lazy AST on each access whose nested properties are only materialized when they are accessed; its properties are not own properties, so spreading it, `Object.keys` or `JSON.stringify` only expose scalar values like `start` and `end` and drop `type` and child nodes; mutating the AST is no longer supported as changes are not persisted and may throw (#6257, #6640)
- Lazy AST nodes are instances of classes that keep their buffer private, so reading their child nodes or `parent` through a `Proxy` or through an object inheriting from a node throws a `TypeError` (#6640)
- The `ast` passed to the `shouldTransformCachedModule` hook is now a lazy AST as well (#6257)
- ASTs returned from the `load` or `transform` hooks are now serialized into a binary buffer before Rollup uses them; this carries a performance penalty, should be avoided and might be deprecated in the future; it also discards extra properties of AST nodes and throws a `CANNOT_SERIALIZE_AST` error for node types that are not known to Rollup instead of supporting custom AST nodes (#6257)
- The `signal` option of `parseAstAsync` has been removed as it could not abort an ongoing parsing but at best prevent a not-yet-started parsing, which made its effect unpredictable (#6271)

##### Sourcemaps

- `this.getCombinedSourcemap` now returns a map with a mapping for every word start and non-word character instead of every character when a module has no previous sourcemaps, which makes the map smaller; positions inside a word now map to the start of the word, which is also visible in the bundle sourcemap if a plugin returns this map or merges it into its own (#6696)
- `output.sourcemapScopes` now defaults to `true`, so sourcemaps include the ECMA-426 `scopes` and `ranges` fields by default; this increases map size by roughly a tenth (up to a quarter when `output.sourcemapExcludeSources` is enabled) and adds to build time, and it changes chunk hashes for inline sourcemaps or when `output.sourcemapFileNames` contains `[hash]`. Set `output.sourcemapScopes: false` to opt out (#6707)

##### File System Access

- The `fs` option is no longer experimental, and `this.fs` and `options.fs` now expose exactly the methods of the `RollupFsModule` interface; custom file system implementations must not call the file system exposed by Rollup as nested calls can stall the build (#6586)
- `RollupFsModule` now requires `chmod` and `rm` instead of `rmdir`, and `readFile` must accept an encoding string or `null` as options; custom file system implementations need to implement the new methods and update their `readFile` signature (#6719)

### Deprecations

- Accessing the `name` or `originalFileName` property of an emitted asset now emits a `DEPRECATED_FEATURE` warning, and the properties are no longer enumerable; use `names` and `originalFileNames` instead (#6619)
- The `output.importAttributesKey` option is deprecated; it will be removed in a future version of Rollup (#6619)

### Features

- Rollup no longer installs the native `fsevents` module as an optional dependency on macOS (#5778)
- The `watch.chokidar` options now also support the `backend`, `pollingInterval` and `pollingBinaryInterval` options that chokidar v6 added for choosing and configuring the watch backend (#6599)
- TypeScript types for all ASTs exposed by Rollup are now generated from Rollup's own AST definitions and exported via the `ast` namespace; being discriminated unions, they allow type narrowing via `node.type` and always match the syntax Rollup supports; they try to follow the [ESTree specification](https://github.com/estree/estree) if possible (#5730)
- The ASTs exposed via `moduleInfo.ast` and the `shouldTransformCachedModule` hook are now generated lazily from binary buffers, which significantly reduces processing time and memory when only some AST nodes are needed (#6257)
- The new helpers `parseLazyAst`, `parseLazyAstAsync`, `deserializeAst`, `deserializeLazyAst` and `serializeAst` are exported from `rollup/parseAst` for working with binary AST buffers (#6257)
- The new `this.parseAndWalk` plugin hook and the `parseAndWalk` helper exported from `rollup/parseAst` provide an efficient way to walk the AST of a piece of code: the AST is traversed on the Rust side and only the visited nodes are materialized, and visitor handlers can use `parseChildren` and `skipChildren` to control which children are traversed (#6271)
- When `collectScopes: true` is passed to `this.parseAndWalk` or `parseAndWalk`, the scopes of the visited nodes are collected so that visitor handlers can check via `api.scope.contains(name)` whether an identifier is contained in the current scope, which replaces the need for `attachScopes` from `@rollup/pluginutils` (#6271)
- The same module can now be imported with different import attributes to create separate module instances, e.g. to import a JSON file both as JSON and as raw text (#6266)
- The `load`, `transform` and `shouldTransformCachedModule` hooks now receive the `rawId` of the module in their options while the `resolveId` and `resolveDynamicImport` hooks now receive the `importerRawId` of the importing module (#6266)
- The `resolveImportMeta` and `resolveFileUrl` hooks now receive the `moduleRawId` of the module in their options, and the `renderDynamicImport` hook now receives `moduleRawId`, `moduleAttributes` and `targetModuleRawId` (#6266)
- The function form of the `external` option now receives the `attributes`, `importerAttributes` and `importerRawId` in a fourth argument while the function forms of `output.globals` and `output.paths` now receive the import `attributes` in an additional argument (#6266)
- The object and function forms of `output.globals` and `output.paths` continue to use the id without import attributes (`rawId`) of external modules, so existing entries also match modules with import attributes (#6266)
- Rollup now emits an `AMBIGUOUS_GLOBAL_NAME` warning when the object form of `output.globals` maps several import attribute variants of the same external module to a single global name as only the function form can distinguish them (#6266)
- `this.resolve`, `this.load`, `this.getModuleInfo` and the `id`, `importer` and `implicitlyLoadedAfterOneOf` options of `this.emitFile` now also accept `{ rawId, attributes }` objects besides module ids, and `EmittedChunk` gained an `attributes` option (#6266, #6756)
- `RenderedModule` gained `rawId` and `attributes` while `PreRenderedChunk` gained `facadeModuleRawId` and `facadeModuleAttributes` (#6266)
- Manual chunks that are only loaded via dynamic imports now behave like dynamic entries, so modules that are already loaded when the manual chunk is imported stay in the importing chunk (#6533)
- The `CIRCULAR_CHUNK` warning now only gives manual chunk advice when a manual chunk is part of the cycle, and that advice depends on `onlyExplicitManualChunks` (#6533)
- The `attributes` option of `this.load` now determines which module instance is loaded, so resolutions returned by `this.resolve` can be passed to it directly, and attributes that contradict those encoded in the id, e.g. an id taken from `moduleInfo`, throw a `CONFLICTING_MODULE_ATTRIBUTES` error (#6653)
- The object form of `output.manualChunks` now also accepts modules with import attributes, given as `{ rawId, attributes }` objects or as ids that encode the attributes (#6653)
- `importedIdResolutions` and `dynamicallyImportedIdResolutions` now use the new `ResolvedImport` type, which includes the `rawId` of the module (#6653)
- Lazy ASTs now expose a `parent` link, including the nodes passed to `parseAndWalk` visitors, which is typed per node type via the new `ast.ParentOf` and `ast.LazyNode` types (#6640)
- Lazy AST nodes are instances of one generated class per node type, which reduces the memory needed to materialize a full AST by about 15% (#6640)
- `this.parse`, `this.parseAndWalk` and the helpers exported from `rollup/parseAst` accept a new `codeEditor` option and additionally return a `CodeEditor`, a magic-string instance prepared with the positions of all AST nodes, so plugins can edit code and generate a map without adding a magic-string dependency; `generateMap` also maps unedited code at the granularity of AST nodes, and `parseAndWalk` visitors receive the editor as `api.codeEditor` (#6696)
- The new `ParseOptions`, `PluginParseOptions` and `ParseAndWalkOptions` types describe the options of the standalone parsers, of `this.parse` and of `parseAndWalk`, the new `PluginParse` type describes `this.parse`, the new `CodeEditor` type describes the supported subset of magic-string's API, and the new `ParseResult` and `CodeEditorParseResult` types describe parse results that may contain the editor or always contain it, respectively (#6696, #6722)
- The Rust parser now collects the position of every AST node while converting it to the binary buffer, and modules use these positions directly instead of registering them node by node in JavaScript, which speeds up module initialization (#6696)
- AST buffers with an incompatible format, e.g. from a cache or from `serializeAst` output created by a different Rollup version, are no longer misread: `deserializeAst` and `deserializeLazyAst` throw an `INVALID_AST_BUFFER_VERSION` error, and incompatible buffers in a cache are ignored with a single warning, so the affected modules are re-parsed (#6696)
- Sourcemaps now include the ECMA-426 `scopes` and `ranges` fields by default, so debuggers can show the original scope tree and the variables of each scope; the new `output.sourcemapScopes` option can disable this (#6707)
- `this.fs` and the `fs` option now provide the `chmod` and `rm` methods, so plugins can change permissions and remove files and directories without accessing `node:fs` directly (#6719)
- `this.parse` accepts a new `async` option: with `{ async: true }`, it parses on a different thread in native builds and returns a promise with the same result, so plugins can opt in before a future major version makes this the default, while `async: false` keeps returning the result directly (#6722)
- The new `this.createCodeEditor` returns a `CodeEditor` for code that Rollup did not parse, so plugins can edit arbitrary strings and generate a map with the magic-string version bundled into Rollup; its maps contain a mapping at every word boundary and never contain scopes (#6732)

### Bug Fixes

- Rollup no longer panics when parsing JSX that contains namespaced element names like `<a:b />` (#6271)
- When `experimentalMinChunkSize` is used together with `onlyExplicitManualChunks: true`, loading an entry no longer runs side effects of unrelated manual chunk modules (#6533)
- When the same dynamic import is reached from several entries, the dynamically imported chunk no longer imports from an unrelated entry chunk and thereby runs that entry's side effects (#6533)
- Chunks emitted with `implicitlyLoadedAfterOneOf` are no longer missing from the output when their module is fully tree-shaken, e.g. when using `preserveModules`, which made `this.getFileName` throw for their reference id (#6533)
- Builds no longer stall without an error message when `load` hooks await `this.load` while all `maxParallelFileOps` slots are taken (#6586)
- Invalid dynamic import attributes now emit the `INVALID_IMPORT_ATTRIBUTE` warning only once (#6653)

### Pull Requests

- [#5730](https://github.com/rollup/rollup/pull/5730): [v5.0] Make Rollup generate its own AST types (@lukastaegert)
- [#5778](https://github.com/rollup/rollup/pull/5778): [v5.0] Update to chokidar v4 (@re-taro, @lukastaegert)
- [#6248](https://github.com/rollup/rollup/pull/6248): [v5.0] Use "with" as the keyword of import attributes by default (@TrickyPi)
- [#6257](https://github.com/rollup/rollup/pull/6257): [v5.0] Put binary AST buffers into cache (@lukastaegert)
- [#6266](https://github.com/rollup/rollup/pull/6266): [v5.0] Support importing the same module with different import attributes (@TrickyPi, @lukastaegert)
- [#6271](https://github.com/rollup/rollup/pull/6271): [v5.0] Implement efficient AST walking API (@lukastaegert)
- [#6531](https://github.com/rollup/rollup/pull/6531): [v5.0] Update chokidar to v5 (@lukastaegert)
- [#6532](https://github.com/rollup/rollup/pull/6532): [v5.0] Require Node.js 22.12.0 (@lukastaegert)
- [#6533](https://github.com/rollup/rollup/pull/6533): [v5.0] Rework manual chunks for Rollup 5 (@lukastaegert)
- [#6548](https://github.com/rollup/rollup/pull/6548): [v5.0] Add Mocha GitHub Actions test reports (@lukastaegert)
- [#6557](https://github.com/rollup/rollup/pull/6557): [v5.0] Clean up vulnerability exceptions (@lukastaegert)
- [#6558](https://github.com/rollup/rollup/pull/6558): [v5.0] Improve release scripts: TypeScript, tests and tag-based release detection (@lukastaegert)
- [#6585](https://github.com/rollup/rollup/pull/6585): [v5.0] Call assetFileNames only once per deduplicated asset (@lukastaegert)
- [#6586](https://github.com/rollup/rollup/pull/6586): [v5.0] Let maxParallelFileOps only limit file operations via the fs API (@lukastaegert)
- [#6597](https://github.com/rollup/rollup/pull/6597): [v5.0] Update dependency pretty-ms to v10 (@renovate[bot], @lukastaegert)
- [#6599](https://github.com/rollup/rollup/pull/6599): [v5.0] Update dependency chokidar to v6 (@renovate[bot], @lukastaegert)
- [#6619](https://github.com/rollup/rollup/pull/6619): [v5.0] Remove and activate deprecated features (@lukastaegert)
- [#6624](https://github.com/rollup/rollup/pull/6624): [v5.0] Improve migration guide and changelog (@lukastaegert)
- [#6640](https://github.com/rollup/rollup/pull/6640): [v5.0] Add parent links to lazy ASTs and make lazy traversal fast (@lukastaegert)
- [#6653](https://github.com/rollup/rollup/pull/6653): [v5.0] Respect import attributes in this.load and related APIs (@TrickyPi, @lukastaegert)
- [#6696](https://github.com/rollup/rollup/pull/6696): [v5.0] Precompute sourcemap locations and add a code editor API (@lukastaegert)
- [#6707](https://github.com/rollup/rollup/pull/6707): [v5.0] Emit ECMA-426 source map scopes (@lukastaegert)
- [#6713](https://github.com/rollup/rollup/pull/6713): [v5.0] Match hook filters against rawId (@lukastaegert)
- [#6719](https://github.com/rollup/rollup/pull/6719): [v5.0] Extend this.fs with chmod and rm (@lukastaegert)
- [#6722](https://github.com/rollup/rollup/pull/6722): [v5.0] Allow this.parse to parse asynchronously (@lukastaegert)
- [#6732](https://github.com/rollup/rollup/pull/6732): [v5.0] Add `this.createCodeEditor` for code that Rollup did not parse (@lukastaegert)
- [#6736](https://github.com/rollup/rollup/pull/6736): [v5.0] Do not match virtual modules in plugin hook filters (@lukastaegert)
- [#6756](https://github.com/rollup/rollup/pull/6756): [v5.0] Normalize composite module ids in resolve hooks and emitted chunks (@lukastaegert)

For previous changelogs, see

- [Rollup 4.x](./CHANGELOG-4.md)
- [Rollup 3.x](./CHANGELOG-3.md)
- [Rollup 2.x](./CHANGELOG-2.md)
- [Rollup 1.x](./CHANGELOG-1.md)
- [Rollup 0.x](./CHANGELOG-0.md)
