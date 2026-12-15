# rollup changelog

## 4.71.1

_2026-12-15_

### Bug Fixes

- Prevent accidental double-declarations from default exported unused anonymous classes with side effects (#6742)
- Retain unary plus on BigInt as side effect (#6743)
- Ensure AMD and SystemJS module ids are properly escaped (#6750)

### Pull Requests

- [#6742](https://github.com/rollup/rollup/pull/6742): Deconflict unused anonymous default classes (@sohan-bhat, @lukastaegert)
- [#6743](https://github.com/rollup/rollup/pull/6743): Retain unary plus on BigInt literals as it throws a TypeError (@slaymed)
- [#6747](https://github.com/rollup/rollup/pull/6747): Fix the preload output in the renderDynamicImport example (@Alind1007, @lukastaegert)
- [#6748](https://github.com/rollup/rollup/pull/6748): docs: update moved React issue link (@seunggabi, @lukastaegert)
- [#6750](https://github.com/rollup/rollup/pull/6750): Escape the AMD id and the SystemJS name in generated code (@lukastaegert)

## 4.71.0

_2026-12-13_

### Features

- Extend CommonJS detection for import.meta.url and file urls (#6737)

### Bug Fixes

- Track changes in sourcemaps when using the cache (#6721)
- Escape characters in the current working directory when using plugin filters (#6733)
- Ensure referenced object keys are retained in the left value of logical assignments (#6739)
- Avoid invalid code when a simplifying a unary expression after a minus (#6740)

### Pull Requests

- [#6721](https://github.com/rollup/rollup/pull/6721): fix: invalidate cached module when load sourcemap changes (@ShianMike)
- [#6733](https://github.com/rollup/rollup/pull/6733): Fix plugin hook filter patterns for glob characters in the cwd and in the browser build (@lukastaegert)
- [#6734](https://github.com/rollup/rollup/pull/6734): Update minor/patch updates (@renovate[bot])
- [#6735](https://github.com/rollup/rollup/pull/6735): Lock file maintenance (@renovate[bot], @lukastaegert)
- [#6737](https://github.com/rollup/rollup/pull/6737): Resolve CommonJS import.meta.url in Node with a DOM shim (@azizu06)
- [#6739](https://github.com/rollup/rollup/pull/6739): Keep the previous left value of logical assignments (@sohan-bhat)
- [#6740](https://github.com/rollup/rollup/pull/6740): Insert a space when a simplified unary expression follows a minus (@slaymed)
- [#6741](https://github.com/rollup/rollup/pull/6741): Stop counting updates in the watch test for a deleted file (@vjuux, @lukastaegert)

## 4.70.2

_2026-12-09_

### Bug Fixes

- Do not replace namespace member accesses with named imports for external namespaces that are reexported via an internal module (#6683)
- Ensure namespace objects keep dynamic default exports dynamic (#6723)
- Ensure the value of the export default declaration remains the value of the declaration if a reassigned variable is exported (#6726)
- Support module ids with ":" for global values on the command line (#6728)

### Pull Requests

- [#6683](https://github.com/rollup/rollup/pull/6683): fix: keep external star reexports dynamic in namespace access (@BlueX888, @lukastaegert)
- [#6723](https://github.com/rollup/rollup/pull/6723): Keep default declaration namespace exports live (@clean99)
- [#6726](https://github.com/rollup/rollup/pull/6726): Preserve default export values read before reassignment (@anlonely, @lukastaegert)
- [#6728](https://github.com/rollup/rollup/pull/6728): Split --globals pairs at the last colon so module ids may contain colons (@farisbasha, @lukastaegert)
- [#6730](https://github.com/rollup/rollup/pull/6730): Document how moduleSideEffects applies to static imports (@cheezone, @lukastaegert)

## 4.70.1

_2026-12-08_

### Bug Fixes

- Ensure that exported anonymous functions can still keep their names inferred from their declaration in exported SystemJS bindings (#6701)

### Pull Requests

- [#6701](https://github.com/rollup/rollup/pull/6701): Preserve inferred names of anonymous functions and classes in SystemJS exports (@itisrmk, @devin-ai-integration[bot], @lukastaegert)
- [#6720](https://github.com/rollup/rollup/pull/6720): docs: fix CLI and JS API statements that do not match Rollup (@imssurya, @lukastaegert)

## 4.70.0

_2026-12-04_

### Features

- Add a new `originalMessage` parameter to augmented rollup logs (#6714)

### Bug Fixes

- Allow specifying "-" for stdin as parameter of the `input` CLI option (#6688)

### Pull Requests

- [#6688](https://github.com/rollup/rollup/pull/6688): Fix bare dash values for CLI input and file (@azizu06, @lukastaegert)
- [#6714](https://github.com/rollup/rollup/pull/6714): Preserve original messages in augmented logs (@clean99)
- [#6715](https://github.com/rollup/rollup/pull/6715): Update minor/patch updates (@renovate[bot])
- [#6716](https://github.com/rollup/rollup/pull/6716): Lock file maintenance (@renovate[bot], @lukastaegert)

## 4.69.3

_2026-12-02_

### Bug Fixes

- Support config file paths with quotes and special characters in transpiled config files (#6712)

### Pull Requests

- [#6712](https://github.com/rollup/rollup/pull/6712): Escape config file paths in transpiled import.meta (@lukastaegert)

## 4.69.2

_2026-12-01_

### Bug Fixes

- Improve startup performance for non-MinGW Windows builds (#6709)

### Pull Requests

- [#6709](https://github.com/rollup/rollup/pull/6709): Only probe for MinGW when loading the Windows x64 binding (@marcpems, @lukastaegert)
- [#6710](https://github.com/rollup/rollup/pull/6710): Add a Security page documenting the limits of our guarantees (@lukastaegert)
- [#6711](https://github.com/rollup/rollup/pull/6711): docs: illustrate multiple outputs with the JavaScript API (@lxj808624, @lukastaegert)

## 4.69.1

_2026-11-30_

### Bug Fixes

- Avoid cycles involving awaited top-level imports when using `experimentalMinChunkSize` (#6656)

### Pull Requests

- [#6656](https://github.com/rollup/rollup/pull/6656): Avoid awaited import cycles when merging small chunks (@manav4u, @lukastaegert)
- [#6708](https://github.com/rollup/rollup/pull/6708): docs: clarify how to check internal documentation links (@jepharaujo)

## 4.69.0

_2026-11-29_

### Features

- Respect the `--environment` option when loading the config file (#6690)
- Move OpenBSD target to 8.0 (#6699)

### Pull Requests

- [#6690](https://github.com/rollup/rollup/pull/6690): Apply environment options when loading Rollup configs programmatically (@xixi-box, @lukastaegert)
- [#6699](https://github.com/rollup/rollup/pull/6699): ci: bump openbsd version (7.8 -> 8.0) (@edshot99)

## 4.68.9

_2026-11-27_

### Bug Fixes

- Avoid some unnecessary allocations for a noticable performance boost on builds (#6698)
- Include bundles Rust dependencies in license file (#6684)
- Ensure that switching imports that only differ by hash change the file hash (#6686)
- Make sure to flush stdout and stderr when using --forceExit (#6691)
- Use fallback for sourcemap locations on unmapped lines (#6695)

### Pull Requests

- [#6684](https://github.com/rollup/rollup/pull/6684): feat: generate license files for Rust dependencies (@lukastaegert)
- [#6686](https://github.com/rollup/rollup/pull/6686): Preserve dependency reference order in chunk hashes (@xixi-box)
- [#6691](https://github.com/rollup/rollup/pull/6691): Fix truncated stdout with --forceExit (@h55n, @lukastaegert)
- [#6695](https://github.com/rollup/rollup/pull/6695): Keep diagnostics at generated locations on unmapped lines (@XSY-28)
- [#6698](https://github.com/rollup/rollup/pull/6698): perf: create path tracker roots lazily (@g4lb, @lukastaegert)
- [#6702](https://github.com/rollup/rollup/pull/6702): Update msys2/setup-msys2 digest to 3c51bf6 (@renovate[bot])
- [#6703](https://github.com/rollup/rollup/pull/6703): Update minor/patch updates (@renovate[bot])
- [#6704](https://github.com/rollup/rollup/pull/6704): Update swc monorepo (major) (@renovate[bot], @lukastaegert)
- [#6705](https://github.com/rollup/rollup/pull/6705): Lock file maintenance (@renovate[bot], @lukastaegert)

## 4.68.8

_2026-11-21_

### Bug Fixes

- Hoist namespace objects if necessary to avoid broken output (#6672)
- Do not try to auto-install source-map-support as it was causing some issues (#6682)

### Pull Requests

- [#6672](https://github.com/rollup/rollup/pull/6672): Create namespace objects early when a cycle can read them before their module runs (@waw666waw666)
- [#6673](https://github.com/rollup/rollup/pull/6673): docs: explain why async methods are preferred in plugins (@CharoenwitKunna, @lukastaegert)
- [#6674](https://github.com/rollup/rollup/pull/6674): docs: document warning and error properties (@CharoenwitKunna, @lukastaegert)
- [#6675](https://github.com/rollup/rollup/pull/6675): docs: document dynamic expressions in import() (@CharoenwitKunna, @lukastaegert)
- [#6676](https://github.com/rollup/rollup/pull/6676): docs: clarify that --perf omits asynchronous plugin hook time (@CharoenwitKunna, @lukastaegert)
- [#6678](https://github.com/rollup/rollup/pull/6678): Update dtolnay/rust-toolchain digest to 3900882 (@renovate[bot], @lukastaegert)
- [#6679](https://github.com/rollup/rollup/pull/6679): Update minor/patch updates (@renovate[bot])
- [#6680](https://github.com/rollup/rollup/pull/6680): Update dependency eslint-plugin-unicorn to v80 (@renovate[bot])
- [#6681](https://github.com/rollup/rollup/pull/6681): Lock file maintenance (@renovate[bot])
- [#6682](https://github.com/rollup/rollup/pull/6682): fix(cli): stop installing source-map-support (@lukastaegert)

## 4.68.7

_2026-11-18_

### Bug Fixes

- Revert previous fix as it was breaking bundling in certain cases (#6671)

### Pull Requests

- [#6671](https://github.com/rollup/rollup/pull/6671): Revert previous fix to fail with a parse error instead of exhausting the native stack (@lukastaegert)

## 4.68.6

_2026-11-18_

### Bug Fixes

- Fail the build with a parse error instead of a native stack overflow for deeply nested expressions (#6669)

### Pull Requests

- [#6669](https://github.com/rollup/rollup/pull/6669): fix: fail with a parse error instead of exhausting the native stack (@lukastaegert)

## 4.68.5

_2026-11-17_

### Bug Fixes

- Improve handling of repeated file updates in watch mode for Linux and Windows (#6637)
- Properly handle `this` in JSX member expressions (#6654)

### Pull Requests

- [#6637](https://github.com/rollup/rollup/pull/6637): Rebuild with the latest content when a watched file changes in quick succession (@privatenumber, @lukastaegert)
- [#6654](https://github.com/rollup/rollup/pull/6654): Keep `this` in JSX member expressions (@luantaraschi, @lukastaegert)
- [#6667](https://github.com/rollup/rollup/pull/6667): Migrate Renovate config (@renovate[bot])

## 4.68.4

_2026-11-16_

### Bug Fixes

- Ensure that mutations of arguments to certain global methods are respected in analysis (#6661)
- Ensure dynamic imports resolution via plugin is handled equivalently to regular dynamic imports (#6665)

### Pull Requests

- [#6661](https://github.com/rollup/rollup/pull/6661): Deoptimize arguments that known globals expose via their return value (@waw666waw666)
- [#6665](https://github.com/rollup/rollup/pull/6665): Fix resolution info for dynamic imports resolved by plugins (@TrickyPi, @lukastaegert)
- [#6666](https://github.com/rollup/rollup/pull/6666): Document base URL caveats for emitted file URLs (@lukastaegert)

## 4.68.3

_2026-11-13_

### Bug Fixes

- Fix generated code in non-ESM formats for assignments and exported declarations in loops and single-statement bodies (#6651)
- Ensure rollup does not make assumptions about the contents of an array where the length has been reassigned (#6655)

### Pull Requests

- [#6651](https://github.com/rollup/rollup/pull/6651): Fix system format updates for destructuring and for-loop assignments (@rome-xi, @lukastaegert)
- [#6655](https://github.com/rollup/rollup/pull/6655): Deoptimize array elements when the length is assigned (@waw666waw666, @lukastaegert)
- [#6657](https://github.com/rollup/rollup/pull/6657): docs: remove the dead repl.it reproduction option from the bug report template (@abd1rahmane, @lukastaegert)
- [#6658](https://github.com/rollup/rollup/pull/6658): Update minor/patch updates (@renovate[bot])
- [#6659](https://github.com/rollup/rollup/pull/6659): Lock file maintenance (@renovate[bot])
- [#6660](https://github.com/rollup/rollup/pull/6660): Lock file maintenance (@renovate[bot])
- [#6662](https://github.com/rollup/rollup/pull/6662): Update minor/patch updates (@renovate[bot], @lukastaegert)
- [#6663](https://github.com/rollup/rollup/pull/6663): Lock file maintenance (@renovate[bot])

## 4.68.2

_2026-11-09_

### Bug Fixes

- Fail if generated file names would write outside the target directory using Windows drive-relative paths (#6652)

### Pull Requests

- [#6652](https://github.com/rollup/rollup/pull/6652): Reject Windows drive-relative output file names (@lukastaegert)

## 4.68.1

_2026-11-09_

### Bug Fixes

- Improve namespace object generation in cyclic imports (#6644)
- Warn about deleting or reassigning namespace members but make those operations catchable runtime errors (#6645)
- Do not generate invalid code for non-esm output when exporting destructing declarations with defaults (#6648)

### Pull Requests

- [#6638](https://github.com/rollup/rollup/pull/6638): docs: add missing options to the config file example (@Aryapatel-007, @lukastaegert)
- [#6639](https://github.com/rollup/rollup/pull/6639): List --interop modes in CLI help instead of --no-interop (@ZainnQureshii, @lukastaegert)
- [#6643](https://github.com/rollup/rollup/pull/6643): docs: update the ES modules sentence in the introduction (@vigohan95)
- [#6644](https://github.com/rollup/rollup/pull/6644): Defer namespace bindings initialized later in a cycle (@mayankdhingra02)
- [#6645](https://github.com/rollup/rollup/pull/6645): Preserve namespace property references in delete expressions (@mayankdhingra02, @lukastaegert)
- [#6648](https://github.com/rollup/rollup/pull/6648): Fix invalid output for exported destructuring declarations with defaults (@trleo, @lukastaegert)

## 4.68.0

_2026-11-06_

### Features

- Use the directory name instead of "index" for dynamic chunks of `index.js` files (#6630)
- Support tree-shaking of namespace members through default exports (#6631)
- Use cached sourcemaps if available when reading cached files (#6636)

### Bug Fixes

- No longer confuse import names starting with a literal "*" with internal namespace import placeholders (#6628)
- Resolve a situation where a shared module accessed through different dynamic imports was wrongly merged into the first (#6632)

### Pull Requests

- [#6628](https://github.com/rollup/rollup/pull/6628): Preserve import and export names starting with "*" (@clean99, @lukastaegert)
- [#6630](https://github.com/rollup/rollup/pull/6630): Name dynamic chunks of index files after their directory (@clean99, @lukastaegert)
- [#6631](https://github.com/rollup/rollup/pull/6631): Tree-shake namespace members accessed through a default export (@thelastbackspace)
- [#6632](https://github.com/rollup/rollup/pull/6632): Record live dynamic import edges for chunk assignment (@mayankdhingra02, @lukastaegert)
- [#6633](https://github.com/rollup/rollup/pull/6633): Update minor/patch updates (@renovate[bot], @lukastaegert)
- [#6634](https://github.com/rollup/rollup/pull/6634): Update swc monorepo (major) (@renovate[bot], @lukastaegert)
- [#6635](https://github.com/rollup/rollup/pull/6635): Lock file maintenance (@renovate[bot], @lukastaegert)
- [#6636](https://github.com/rollup/rollup/pull/6636): Do not decode cached sourcemaps again when reusing cached modules (@Ice-Hazymoon, @lukastaegert)

## 4.67.5

_2026-11-04_

### Bug Fixes

- Do not ignore `output.sourcemapFile` when the `output.file` option is not used (#6623)
- Change chunk hash when debug IDs are enabled/disabled (#6625)
- Avoid an unnecessary optional dependency on Linux system (#6627)

### Pull Requests

- [#6623](https://github.com/rollup/rollup/pull/6623): Honor `output.sourcemapFile` when `output.file` is not set (@simpleqt)
- [#6625](https://github.com/rollup/rollup/pull/6625): Include debug ID comments in chunk hashes (@clean99, @lukastaegert)
- [#6627](https://github.com/rollup/rollup/pull/6627): Do not publish the build-only @napi-rs/lzma-linux-x64-gnu optional dependency (@christophehurpeau, @lukastaegert)

## 4.67.4

_2026-11-01_

### Bug Fixes

- Make rollup work again on older Xeon processors (#6622)

### Pull Requests

- [#6622](https://github.com/rollup/rollup/pull/6622): Build linux-x64-gnu C code for baseline x86-64 CPUs (@TrickyPi)

## 4.67.3

_2026-10-31_

### Bug Fixes

- Ensure line breaks in module ids are handled correctly in imports (#6620)

### Pull Requests

- [#6620](https://github.com/rollup/rollup/pull/6620): Preserve line terminators in module ids (@clean99, @lukastaegert)

## 4.67.2

_2026-10-30_

### Features

- Support X64 Android (#6603)

### Pull Requests

- [#6603](https://github.com/rollup/rollup/pull/6603): Add android-x64 native build (@x-labb, @lukastaegert)
- [#6605](https://github.com/rollup/rollup/pull/6605): Install libatomic1 for Node 26 in smoke test containers (@lukastaegert)
- [#6606](https://github.com/rollup/rollup/pull/6606): Update minor/patch updates (@renovate[bot], @lukastaegert)
- [#6608](https://github.com/rollup/rollup/pull/6608): Update dependency eslint-plugin-unicorn to v79 (@renovate[bot])
- [#6610](https://github.com/rollup/rollup/pull/6610): Lock file maintenance (@renovate[bot])
- [#6611](https://github.com/rollup/rollup/pull/6611): Lock file maintenance (@renovate[bot])
- [#6612](https://github.com/rollup/rollup/pull/6612): Lock file maintenance (@renovate[bot])
- [#6615](https://github.com/rollup/rollup/pull/6615): Lock file maintenance (@renovate[bot])
- [#6616](https://github.com/rollup/rollup/pull/6616): Update estree dependency (@lukastaegert)

## 4.66.0

_2026-10-28_

### Features

- Support `null` sources in plugin-generated sourcemaps (#6600)
- Support plugin-generated "index" sourcemaps (#6601)

### Bug Fixes

- Preserve rendering errors when the `rendereError` hook fails (#6602)

### Pull Requests

- [#6600](https://github.com/rollup/rollup/pull/6600): Treat null sources in plugin sourcemaps as unmapped (@wleeaf, @lukastaegert)
- [#6601](https://github.com/rollup/rollup/pull/6601): Flatten index sourcemaps returned by plugins (@wleeaf, @lukastaegert)
- [#6602](https://github.com/rollup/rollup/pull/6602): Preserve rendering errors when renderError fails (@shuaiyafei)

## 4.65.1

_2026-10-26_

### Bug Fixes

- Ensure tree-shaking also respect `Symbol.dispose` for async disposal (#6556)

### Pull Requests

- [#6556](https://github.com/rollup/rollup/pull/6556): Fix tree-shaking of disposable resources (@TrickyPi, @lukastaegert)
- [#6595](https://github.com/rollup/rollup/pull/6595): Update dtolnay/rust-toolchain digest to b725eda (@renovate[bot])
- [#6596](https://github.com/rollup/rollup/pull/6596): Update minor/patch updates (@renovate[bot])
- [#6598](https://github.com/rollup/rollup/pull/6598): Lock file maintenance (@renovate[bot], @lukastaegert)

## 4.65.0

_2026-10-22_

### Features

- Support synthetic named exports in namespaces when preserving modules (#6589)

### Bug Fixes

- Fix a situation where unaligned sourcemaps resulted in a wrong segment (#6591)
- Forward startup errors on native module load when starting rollup (#6592)

### Pull Requests

- [#6589](https://github.com/rollup/rollup/pull/6589): Merge synthetic named exports into static namespaces when preserving modules (@b84330808, @lukastaegert)
- [#6590](https://github.com/rollup/rollup/pull/6590): Stabilize flaky watch test "treats filenames literally, not as globs" (@lukastaegert)
- [#6591](https://github.com/rollup/rollup/pull/6591): Use the last sourcemap segment for log locations after its start (@Dev-next-gen)
- [#6592](https://github.com/rollup/rollup/pull/6592): Preserve native module load errors (@shuaiyafei, @lukastaegert)
- [#6593](https://github.com/rollup/rollup/pull/6593): Close bundles in the Gulp examples (@shuaiyafei, @lukastaegert)
- [#6594](https://github.com/rollup/rollup/pull/6594): Improve review instructions and resolve audit (@lukastaegert)

## 4.64.12

_2026-10-20_

### Bug Fixes

- Allow generating logs from transform hooks at position 0 (#6587)
- Properly handle global or sticky regular expressions for file names (#6588)

### Pull Requests

- [#6587](https://github.com/rollup/rollup/pull/6587): Fix transform diagnostics at position zero (@shuaiyafei)
- [#6588](https://github.com/rollup/rollup/pull/6588): Match stateful external regular expressions consistently (@shuaiyafei)

## 4.64.10

_2026-10-18_

### Bug Fixes

- Avoid breaking lazy loading when a dynamic import only contains reexports from a manual chunk (#6583)
- Ensure HTML entities in JSX are properly decoded in the output (#6584)

### Pull Requests

- [#6583](https://github.com/rollup/rollup/pull/6583): Track manual chunk dependencies when merging small chunks (@ybai08, @lukastaegert)
- [#6584](https://github.com/rollup/rollup/pull/6584): Use decoded values for JSX string attributes (@luantaraschi)

## 4.64.9

_2026-10-17_

### Bug Fixes

- Ensure export live-bindings are properly maintained for aliased exports (#6576)
- Retain typed array constructor calls if the argument has iteration side effects (#6582)

### Pull Requests

- [#6576](https://github.com/rollup/rollup/pull/6576): Fix live bindings for aliased reassigned exports (@oxura, @lukastaegert)
- [#6582](https://github.com/rollup/rollup/pull/6582): Retain typed array constructors that iterate their argument (@joshuablac, @lukastaegert)

## 4.64.8

_2026-10-17_

### Bug Fixes

- Ensure chunk hashes change when sourcemap comments change (#6509)
- Resolve some relative import resolution edge cases (#6522)

### Pull Requests

- [#6509](https://github.com/rollup/rollup/pull/6509): fix: include sourcemap comments in chunk hashes (@snoopuppy582, @wangxpych, @lukastaegert)
- [#6522](https://github.com/rollup/rollup/pull/6522): fix(browser): match node's join and relative for "." and ".." segments (@luantaraschi, @lukastaegert)
- [#6577](https://github.com/rollup/rollup/pull/6577): Update dtolnay/rust-toolchain digest to 686976e (@renovate[bot])
- [#6578](https://github.com/rollup/rollup/pull/6578): Update minor/patch updates (@renovate[bot])
- [#6579](https://github.com/rollup/rollup/pull/6579): Update swc monorepo (major) (@renovate[bot], @lukastaegert)
- [#6580](https://github.com/rollup/rollup/pull/6580): Lock file maintenance (@renovate[bot], @lukastaegert)
- [#6581](https://github.com/rollup/rollup/pull/6581): Update dependency eslint-plugin-unicorn to v78 (@renovate[bot])

## 4.64.7

_2026-10-15_

### Bug Fixes

- Fix an issue where watching not-yet-created files from plugins did not work if several shared a directory (#6575)

### Pull Requests

- [#6575](https://github.com/rollup/rollup/pull/6575): Report creation of missing watch files sharing a directory on Linux (@lukastaegert)

## 4.64.6

_2026-10-13_

### Bug Fixes

- Do not tree-shake side effects in class instance fields (#6551)
- Extend top-level-await detection to handle asynchronous for...of loops and async disposal (#6563)

### Pull Requests

- [#6551](https://github.com/rollup/rollup/pull/6551): Retain instance field initializers with side effects when instantiating a class (@SulimanAbdulrazzaq, @lukastaegert)
- [#6563](https://github.com/rollup/rollup/pull/6563): Recognize top-level asynchronous loops and disposal (@TrickyPi)
- [#6570](https://github.com/rollup/rollup/pull/6570): Lock file maintenance (@renovate[bot])
- [#6571](https://github.com/rollup/rollup/pull/6571): Align lock file maintenance with other updates (@lukastaegert)
- [#6573](https://github.com/rollup/rollup/pull/6573): Make addWatchFile watch test robust against watcher start-up timing (@lukastaegert)

## 4.64.5

_2026-10-10_

### Bug Fixes

- Prevent cycles when using indirect top-level await for dynamic imports (#6516)

### Pull Requests

- [#6516](https://github.com/rollup/rollup/pull/6516): fix: prevent cycles for indirectly awaited dynamic imports (@ryanchou1994, @lukastaegert)

## 4.64.4

_2026-10-10_

### Bug Fixes

- Support the Rollup WASM build on big-endian hosts (#6559)

### Pull Requests

- [#6559](https://github.com/rollup/rollup/pull/6559): fix: read the AST buffer correctly on big-endian hosts (@pkubaj, @lukastaegert)
- [#6566](https://github.com/rollup/rollup/pull/6566): Update dtolnay/rust-toolchain digest to 89b1218 (@renovate[bot], @lukastaegert)
- [#6567](https://github.com/rollup/rollup/pull/6567): Update minor/patch updates (@renovate[bot])
- [#6568](https://github.com/rollup/rollup/pull/6568): Update dependency eslint-plugin-unicorn to v77 (@renovate[bot], @lukastaegert)
- [#6569](https://github.com/rollup/rollup/pull/6569): Improve PR testing instructions comments (@lukastaegert)

## 4.64.3

_2026-10-08_

### Bug Fixes

- Fix a performance regression when bundling code with deeply nested property calls (#6565)

### Pull Requests

- [#6565](https://github.com/rollup/rollup/pull/6565): Fix path-dependent explosion when including call arguments of reassigned variables (@lukastaegert)

## 4.64.2

_2026-10-07_

### Bug Fixes

- Fix a regression where certain CoreJS helpers were wrongly tree-shaken (#6562)
- Do not show errors from closeBundle if there were also build errors (#6554)

### Pull Requests

- [#6554](https://github.com/rollup/rollup/pull/6554): Preserve build errors when closeBundle fails (@Jo2234, @lukastaegert)
- [#6561](https://github.com/rollup/rollup/pull/6561): Rework REPL artefacts and performance report workflows (@lukastaegert)
- [#6562](https://github.com/rollup/rollup/pull/6562): Do not resolve values of assigned variables returned on all paths (@lukastaegert)

## 4.64.1

_2026-10-07_

### Bug Fixes

- Slightly improve performance when rendering ES output (#6534)

### Pull Requests

- [#6534](https://github.com/rollup/rollup/pull/6534): Avoid repeated export name scans when rendering ES chunks (@irontaek, @lukastaegert)
- [#6552](https://github.com/rollup/rollup/pull/6552): chore(ci): remove redundant rust-src setup (@TrickyPi, @lukastaegert)
- [#6555](https://github.com/rollup/rollup/pull/6555): Lock file maintenance (@renovate[bot], @lukastaegert)

## 4.64.0

_2026-10-02_

### Features

- Improve try-catch deoptimization to cover calling methods on objects (#6541)

### Bug Fixes

- Fix a situation where some feature-detections of core-js were not triggering properly (#6541)

### Pull Requests

- [#6541](https://github.com/rollup/rollup/pull/6541): Retain callbacks of helper methods called from try statements (@lukastaegert)
- [#6542](https://github.com/rollup/rollup/pull/6542): Run additional tests as part of the coverage job (@lukastaegert)
- [#6544](https://github.com/rollup/rollup/pull/6544): Update msys2/setup-msys2 digest to ec48f7c (@renovate[bot], @lukastaegert)
- [#6545](https://github.com/rollup/rollup/pull/6545): Update minor/patch updates (@renovate[bot])
- [#6546](https://github.com/rollup/rollup/pull/6546): Update dependency @mermaid-js/mermaid-cli to v12 (@renovate[bot])
- [#6547](https://github.com/rollup/rollup/pull/6547): Update Rust crate swc_compiler_base to v65 (@renovate[bot])

## 4.63.6

_2026-10-01_

### Bug Fixes

- Ensure external reexports are always imported when used in a reified dynamic namespace (#6540)

### Pull Requests

- [#6527](https://github.com/rollup/rollup/pull/6527): Update minor/patch updates (@renovate[bot])
- [#6529](https://github.com/rollup/rollup/pull/6529): Update dependency eslint-plugin-unicorn to v76 (@renovate[bot])
- [#6530](https://github.com/rollup/rollup/pull/6530): Lock file maintenance (@renovate[bot])
- [#6535](https://github.com/rollup/rollup/pull/6535): Lock file maintenance (@renovate[bot], @lukastaegert)
- [#6540](https://github.com/rollup/rollup/pull/6540): Import external re-exports used by shared-chunk namespace objects (@00200200)

## 4.63.5

_2026-09-24_

### Bug Fixes

- Fix an issue where watch mode would hang instead of terminating when closing via Ctrl+C (#6521)
- Avoid starting overlapping watch mode runs when plugins invalidate files at the wrong time (#6526)
- Fix many edge cases where watch mode events were not properly emitted to listeners, especially when errors occur (#6526)

### Pull Requests

- [#6520](https://github.com/rollup/rollup/pull/6520): Lock file maintenance (@renovate[bot], @lukastaegert)
- [#6521](https://github.com/rollup/rollup/pull/6521): Terminate watch mode via natural process exit when possible (@lukastaegert)
- [#6523](https://github.com/rollup/rollup/pull/6523): Protect cc pin against renovate lock file maintenance (@lukastaegert)
- [#6525](https://github.com/rollup/rollup/pull/6525): docs: fix typos 'interations' and 'coresponding' (@haimingZZ)
- [#6526](https://github.com/rollup/rollup/pull/6526): fix(watch): prevent overlapping runs and other run lifecycle bugs (@lukastaegert)

## 4.63.4

_2026-09-19_

### Bug Fixes

- Ensure meta information of the cached module is exposed in `shouldTransformCachedModule` (#6442)
- Do not create invalid code if import attribute values contain special characters (#6502)

### Pull Requests

- [#6429](https://github.com/rollup/rollup/pull/6429): ci: collect Rust coverage from JS tests in dedicated job (@lukastaegert)
- [#6442](https://github.com/rollup/rollup/pull/6442): fix: expose cached module meta during cache checks (@ychampion, @lukastaegert)
- [#6496](https://github.com/rollup/rollup/pull/6496): docs: name the parameter runHook actually takes (@darkdi, @lukastaegert)
- [#6502](https://github.com/rollup/rollup/pull/6502): Escape quotes and backslashes in import attribute values (@dylanpulver, @lukastaegert)
- [#6517](https://github.com/rollup/rollup/pull/6517): Improve agent instructions (@lukastaegert)
- [#6518](https://github.com/rollup/rollup/pull/6518): fix(deps): update minor/patch updates (@renovate[bot])
- [#6519](https://github.com/rollup/rollup/pull/6519): Request Copilot code review via workflow (@lukastaegert)

## 4.63.3

_2026-09-14_

### Bug Fixes

- Make sure that the internal shims for basename and extname in the browser build fully match NodeJS (#6473)
- Always report and recover from failures on invalidation in watch mode (#6506)
- Respect windows line terminators when tree-shaking in situations where line-breaks need to be removed to prevent automatic semicolon insertion (#6514)

### Pull Requests

- [#6473](https://github.com/rollup/rollup/pull/6473): fix(browser): match node's basename and extname (@luantaraschi, @lukastaegert)
- [#6506](https://github.com/rollup/rollup/pull/6506): fix(watch): await the rerun so listener failures surface as ERROR events (@yoominho91, @irontaek, @lukastaegert)
- [#6514](https://github.com/rollup/rollup/pull/6514): Remove the whole CRLF pair when suppressing ASI (@NgoQuocViet2001)
- [#6515](https://github.com/rollup/rollup/pull/6515): chore(deps): lock file maintenance (@renovate[bot])

## 4.63.2

_2026-09-12_

### Bug Fixes

- Fix a bug when filtering logs for nested properties via the CLI (#6511)

### Pull Requests

- [#6498](https://github.com/rollup/rollup/pull/6498): chore(deps): lock file maintenance (@renovate[bot])
- [#6503](https://github.com/rollup/rollup/pull/6503): fix(deps): update minor/patch updates (@renovate[bot])
- [#6504](https://github.com/rollup/rollup/pull/6504): chore(deps): update dependency eslint-plugin-unicorn to v74 (@renovate[bot])
- [#6505](https://github.com/rollup/rollup/pull/6505): pin mocha to v11 (@renovate[bot], @lukastaegert)
- [#6508](https://github.com/rollup/rollup/pull/6508): docs: fix AGENTS.md 'Generated files' rule to reference real paths (@Larslllllll, @lukastaegert)
- [#6510](https://github.com/rollup/rollup/pull/6510): chore(deps): lock file maintenance (@renovate[bot])
- [#6511](https://github.com/rollup/rollup/pull/6511): Fix nested log filters for primitive values (@jakezwang, @lukastaegert)
- [#6512](https://github.com/rollup/rollup/pull/6512): chore(deps): update dtolnay/rust-toolchain digest to 6bed076 (@renovate[bot], @lukastaegert)
- [#6513](https://github.com/rollup/rollup/pull/6513): fix(deps): update minor/patch updates (@renovate[bot], @lukastaegert)

## 4.63.1

_2026-08-28_

### Bug Fixes

- Revert function return value tracking until the most recent issue is understood (#6490)

### Pull Requests

- [#6489](https://github.com/rollup/rollup/pull/6489): fix(deps): update minor/patch updates (@renovate[bot])
- [#6490](https://github.com/rollup/rollup/pull/6490): Revert improve function return value tracking (@lukastaegert)

## 4.63.0

_2026-08-25_

### Features

- Allow to analyze function return values in many more cases (#6065)

### Pull Requests

- [#6065](https://github.com/rollup/rollup/pull/6065): feat: improve function return value tracking (@cyyynthia, @lukastaegert)
- [#6482](https://github.com/rollup/rollup/pull/6482): Remove unused rendered module sources map (@yoominho91, @irontaek, @lukastaegert)
- [#6483](https://github.com/rollup/rollup/pull/6483): chore(deps): update minor/patch updates (@renovate[bot])
- [#6484](https://github.com/rollup/rollup/pull/6484): fix(deps): update swc monorepo (major) (@renovate[bot], @lukastaegert)
- [#6485](https://github.com/rollup/rollup/pull/6485): chore(deps): lock file maintenance (@renovate[bot], @lukastaegert)
- [#6486](https://github.com/rollup/rollup/pull/6486): chore(deps): lock file maintenance (@renovate[bot])

## 4.62.5

_2026-08-20_

### Bug Fixes

- Resolve an issue where compact mode could result in invalid module concatenations (#6468)

### Pull Requests

- [#6468](https://github.com/rollup/rollup/pull/6468): Keep the semicolon added after a replaced default export (@Jaybhade, @lukastaegert)
- [#6469](https://github.com/rollup/rollup/pull/6469): fix(deps): update minor/patch updates (@renovate[bot])
- [#6470](https://github.com/rollup/rollup/pull/6470): fix(deps): update swc monorepo (major) (@renovate[bot])
- [#6471](https://github.com/rollup/rollup/pull/6471): chore(deps): lock file maintenance (@renovate[bot])
- [#6472](https://github.com/rollup/rollup/pull/6472): chore(deps): update dependency eslint-plugin-unicorn to v73 (@renovate[bot])
- [#6476](https://github.com/rollup/rollup/pull/6476): chore(deps): update dtolnay/rust-toolchain digest to 4360b52 (@renovate[bot])
- [#6477](https://github.com/rollup/rollup/pull/6477): fix(deps): update minor/patch updates (@renovate[bot])
- [#6478](https://github.com/rollup/rollup/pull/6478): chore(deps): lock file maintenance (@renovate[bot])
- [#6479](https://github.com/rollup/rollup/pull/6479): chore(deps): lock file maintenance (@renovate[bot])
- [#6480](https://github.com/rollup/rollup/pull/6480): chore(deps): lock file maintenance (@renovate[bot])

## 4.62.4

_2026-08-01_

### Bug Fixes

- Resolve a regression when using Rollup on older Linux distributions (#6467)

### Pull Requests

- [#6463](https://github.com/rollup/rollup/pull/6463): docs: add llms.txt documentation index for LLMs and agents (@abyworkings-coder, @lukastaegert)
- [#6464](https://github.com/rollup/rollup/pull/6464): fix(deps): update minor/patch updates (@renovate[bot])
- [#6465](https://github.com/rollup/rollup/pull/6465): chore(deps): lock file maintenance (@renovate[bot])
- [#6466](https://github.com/rollup/rollup/pull/6466): chore(deps): lock file maintenance (@renovate[bot])
- [#6467](https://github.com/rollup/rollup/pull/6467): ci: fix linux-gnu glibc regression and enforce glibc ≤ 2.28 compatibility (@lukastaegert)

## 4.62.3

_2026-07-26_

### Bug Fixes

- Sanitize illegal characters preserved modules input base (#6439)

### Pull Requests

- [#6421](https://github.com/rollup/rollup/pull/6421): docs: update x_google_ignoreList link to canonical URL (@DucMinhNe, @lukastaegert)
- [#6422](https://github.com/rollup/rollup/pull/6422): fix(deps): update minor/patch updates (@renovate[bot], @lukastaegert)
- [#6423](https://github.com/rollup/rollup/pull/6423): chore(deps): update actions/checkout action to v7 (@renovate[bot])
- [#6424](https://github.com/rollup/rollup/pull/6424): chore(deps): update dependency eslint-plugin-unicorn to v68 (@renovate[bot], @lukastaegert)
- [#6425](https://github.com/rollup/rollup/pull/6425): chore(deps): lock file maintenance (@renovate[bot], @lukastaegert)
- [#6426](https://github.com/rollup/rollup/pull/6426): chore(deps): lock file maintenance (@renovate[bot])
- [#6432](https://github.com/rollup/rollup/pull/6432): fix: make isLegal idempotent by not using a global-flag regex (@spokodev, @lukastaegert)
- [#6433](https://github.com/rollup/rollup/pull/6433): docs: clarify sideEffects and moduleSideEffects (@ishaanlabs-gg, @lukastaegert)
- [#6434](https://github.com/rollup/rollup/pull/6434): chore(deps): update dtolnay/rust-toolchain digest to 4be7066 (@renovate[bot], @lukastaegert)
- [#6435](https://github.com/rollup/rollup/pull/6435): fix(deps): update minor/patch updates (@renovate[bot])
- [#6436](https://github.com/rollup/rollup/pull/6436): chore(deps): update actions/cache action to v6 (@renovate[bot])
- [#6438](https://github.com/rollup/rollup/pull/6438): chore(deps): lock file maintenance (@renovate[bot], @lukastaegert)
- [#6439](https://github.com/rollup/rollup/pull/6439): Sanitize input base before computing preserved module chunk names (@MahinAnowar, @lukastaegert)
- [#6443](https://github.com/rollup/rollup/pull/6443): chore(deps): update dependency eslint-plugin-unicorn to v71 (@renovate[bot], @lukastaegert)
- [#6444](https://github.com/rollup/rollup/pull/6444): fix(deps): update rust crate swc_compiler_base to v60 (@renovate[bot])
- [#6446](https://github.com/rollup/rollup/pull/6446): chore(deps): update dtolnay/rust-toolchain digest to 4cda84d (@renovate[bot])
- [#6447](https://github.com/rollup/rollup/pull/6447): fix(deps): update minor/patch updates (@renovate[bot])
- [#6448](https://github.com/rollup/rollup/pull/6448): chore(deps): update actions/setup-node action to v7 (@renovate[bot])
- [#6449](https://github.com/rollup/rollup/pull/6449): chore(deps): update dependency eslint-plugin-unicorn to v72 (@renovate[bot])
- [#6450](https://github.com/rollup/rollup/pull/6450): chore(deps): update dependency pinia to v4 (@renovate[bot], @lukastaegert)
- [#6451](https://github.com/rollup/rollup/pull/6451): chore(deps): lock file maintenance (@renovate[bot], @lukastaegert)
- [#6455](https://github.com/rollup/rollup/pull/6455): docs: fix broken commonjs namedExports link in troubleshooting (@Hashim1999164, @lukastaegert)
- [#6456](https://github.com/rollup/rollup/pull/6456): fix(deps): update minor/patch updates (@renovate[bot])
- [#6457](https://github.com/rollup/rollup/pull/6457): chore(deps): update dependency magic-string to v1 (@renovate[bot], @lukastaegert)
- [#6458](https://github.com/rollup/rollup/pull/6458): fix(deps): update swc monorepo (major) (@renovate[bot])
- [#6459](https://github.com/rollup/rollup/pull/6459): chore(deps): lock file maintenance (@renovate[bot])
- [#6460](https://github.com/rollup/rollup/pull/6460): Fix build:docs after rollup update (@lukastaegert)

## 4.62.2

_2026-06-19_

### Bug Fixes

- Do not add spurious side-effect-free external imports to chunks when using minChunkSize (#6411)

### Pull Requests

- [#6411](https://github.com/rollup/rollup/pull/6411): Skip side-effect-free external imports when hoisting is disabled (@morgan-coded, @lukastaegert)
- [#6416](https://github.com/rollup/rollup/pull/6416): refactor(rust/parser_ast): extract property AstConverter write buffer kind logic to new method (@fabianbernhart, @lukastaegert)

## 4.62.1

_2026-06-19_

### Bug Fixes

- Preserve multipart file extensions when deconflicting output chunks (#6408)
- Fix an issue where getLogFilter would match additional logs (#6415)

### Pull Requests

- [#6393](https://github.com/rollup/rollup/pull/6393): Use import attributes for importing JSON (@selfisekai, @lukastaegert)
- [#6408](https://github.com/rollup/rollup/pull/6408): fix: insert conflict numbers before first extension in multi-extension filenames (@LeSingh1, @lukastaegert)
- [#6415](https://github.com/rollup/rollup/pull/6415): fix: advance value past wildcard prefix before suffix check in getLogFilter (@JSap0914, @lukastaegert)
- [#6417](https://github.com/rollup/rollup/pull/6417): chore(deps): update msys2/setup-msys2 digest to 66cd2cc (@renovate[bot])
- [#6418](https://github.com/rollup/rollup/pull/6418): fix(deps): update minor/patch updates (@renovate[bot], @lukastaegert)
- [#6419](https://github.com/rollup/rollup/pull/6419): chore(deps): update dependency eslint-plugin-unicorn to v66 (@renovate[bot])
- [#6420](https://github.com/rollup/rollup/pull/6420): chore(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)

## 4.62.0

_2026-06-13_

### Features

- Ensure that shared dependencies between manual chunks and entry points receive a serparate chunk (#6374)

### Pull Requests

- [#6374](https://github.com/rollup/rollup/pull/6374): Extract the static dependencies imported by manual chunks into separate chunks (@TrickyPi, @lukastaegert)
- [#6405](https://github.com/rollup/rollup/pull/6405): fix(deps): update minor/patch updates (@renovate[bot])
- [#6406](https://github.com/rollup/rollup/pull/6406): chore(deps): pin dependency concurrently to v9 (@renovate[bot], @lukastaegert)
- [#6407](https://github.com/rollup/rollup/pull/6407): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#6409](https://github.com/rollup/rollup/pull/6409): chore(deps): update minor/patch updates to v6.2.0 (@renovate[bot])
- [#6410](https://github.com/rollup/rollup/pull/6410): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#6412](https://github.com/rollup/rollup/pull/6412): fix(deps): update minor/patch updates (@renovate[bot])
- [#6413](https://github.com/rollup/rollup/pull/6413): chore(deps): update dependency eslint-plugin-unicorn to v65 (@renovate[bot])
- [#6414](https://github.com/rollup/rollup/pull/6414): chore(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)

## 4.61.1

_2026-06-04_

### Bug Fixes

- Avoid extraneous newlines when adding headers via plugins (#6403)
- Fix a rare issue where starting Rollup would hang on Windows (#6404)

### Pull Requests

- [#6402](https://github.com/rollup/rollup/pull/6402): Improve documentation for manualPureFunctions (@lukastaegert)
- [#6403](https://github.com/rollup/rollup/pull/6403): Does not add an extra leading line feed for addons (@TrickyPi)
- [#6404](https://github.com/rollup/rollup/pull/6404): fix: set report.excludeNetwork=true before getReport() to avoid blocking PTR lookups (@jdz321, @lukastaegert)

## 4.61.0

_2026-06-01_

### Features

- Sort entry modules to make chunk hashes deterministic (#6391)

### Pull Requests

- [#6376](https://github.com/rollup/rollup/pull/6376): Eliminate AWS credential exposure on fork PRs in REPL artefact workflow (@lukastaegert)
- [#6378](https://github.com/rollup/rollup/pull/6378): fix(deps): update minor/patch updates (@renovate[bot])
- [#6379](https://github.com/rollup/rollup/pull/6379): chore(deps): update dependency lint-staged to v17 (@renovate[bot], @lukastaegert)
- [#6380](https://github.com/rollup/rollup/pull/6380): chore(deps): update dependency lru-cache to v11 (@renovate[bot], @lukastaegert)
- [#6381](https://github.com/rollup/rollup/pull/6381): chore(deps): lock file maintenance (@renovate[bot], @lukastaegert)
- [#6382](https://github.com/rollup/rollup/pull/6382): chore(deps): update dependency @types/node to ^20.19.41 (@renovate[bot])
- [#6386](https://github.com/rollup/rollup/pull/6386): fix(deps): update minor/patch updates (@renovate[bot])
- [#6387](https://github.com/rollup/rollup/pull/6387): chore(deps): update aws-actions/configure-aws-credentials action to v6 (@renovate[bot])
- [#6388](https://github.com/rollup/rollup/pull/6388): fix(deps): update swc monorepo (major) (@renovate[bot], @lukastaegert)
- [#6389](https://github.com/rollup/rollup/pull/6389): chore(deps): lock file maintenance (@renovate[bot])
- [#6391](https://github.com/rollup/rollup/pull/6391): Sort entry modules to make chunk hash names deterministic (@TrickyPi)
- [#6394](https://github.com/rollup/rollup/pull/6394): fix(deps): update minor/patch updates (@renovate[bot], @lukastaegert)
- [#6395](https://github.com/rollup/rollup/pull/6395): chore(deps): update react monorepo to v19 (@renovate[bot], @lukastaegert)
- [#6396](https://github.com/rollup/rollup/pull/6396): fix(deps): update rust crate swc_compiler_base to v57 (@renovate[bot], @lukastaegert)
- [#6397](https://github.com/rollup/rollup/pull/6397): chore(deps): lock file maintenance (@renovate[bot], @lukastaegert)
- [#6400](https://github.com/rollup/rollup/pull/6400): docs: fix broken links (@jiyujie2006)

## 4.60.4

_2026-05-14_

### Bug Fixes

- Improve stability of chunk hashes (#6362)

### Pull Requests

- [#6362](https://github.com/rollup/rollup/pull/6362): fix: stabilize chunk assignment across parallel file reads (@sonukapoor, @Sonu Kapoor, @TrickyPi, @lukastaegert)
- [#6370](https://github.com/rollup/rollup/pull/6370): fix(deps): update minor/patch updates (@renovate[bot])
- [#6371](https://github.com/rollup/rollup/pull/6371): chore(deps): update dependency lru-cache to v11 (@renovate[bot], @lukastaegert)
- [#6372](https://github.com/rollup/rollup/pull/6372): chore(deps): update react monorepo to v19 (major) (@renovate[bot])
- [#6373](https://github.com/rollup/rollup/pull/6373): chore(deps): lock file maintenance (@renovate[bot], @lukastaegert)
- [#6375](https://github.com/rollup/rollup/pull/6375): Resolve vulnerabilities (@lukastaegert)

## 4.60.3

_2026-05-04_

### Bug Fixes

- Ensure nested "exports" variables are not renamed (#6360)

### Pull Requests

- [#6360](https://github.com/rollup/rollup/pull/6360): fix: do not rename nested "exports" bindings that do not conflict (@tariqrafique, @lukastaegert)
- [#6364](https://github.com/rollup/rollup/pull/6364): chore(deps): update msys2/setup-msys2 digest to e989830 (@renovate[bot])
- [#6365](https://github.com/rollup/rollup/pull/6365): fix(deps): update minor/patch updates (@renovate[bot])
- [#6366](https://github.com/rollup/rollup/pull/6366): fix(deps): update swc monorepo (major) (@renovate[bot])
- [#6367](https://github.com/rollup/rollup/pull/6367): chore(deps): lock file maintenance (@renovate[bot], @lukastaegert)
- [#6368](https://github.com/rollup/rollup/pull/6368): docs: add missing backticks in `plugin-development` (@lumirlumir, @lukastaegert)

## 4.60.2

_2026-04-18_

### Bug Fixes

- Resolve a variable rendering bug when generating different formats from the same build (#6350)

### Pull Requests

- [#6327](https://github.com/rollup/rollup/pull/6327): docs: fix various typos in source and documentation (@Abhi3975, @lukastaegert)
- [#6331](https://github.com/rollup/rollup/pull/6331): fix(deps): update minor/patch updates (@renovate[bot])
- [#6332](https://github.com/rollup/rollup/pull/6332): chore(deps): update codecov/codecov-action action to v6 (@renovate[bot])
- [#6333](https://github.com/rollup/rollup/pull/6333): chore(deps): update dependency eslint-plugin-unicorn to v64 (@renovate[bot])
- [#6334](https://github.com/rollup/rollup/pull/6334): fix(deps): update rust crate swc_compiler_base to v51 (@renovate[bot])
- [#6335](https://github.com/rollup/rollup/pull/6335): chore(deps): lock file maintenance (@renovate[bot], @lukastaegert)
- [#6346](https://github.com/rollup/rollup/pull/6346): fix(deps): update minor/patch updates (@renovate[bot])
- [#6347](https://github.com/rollup/rollup/pull/6347): chore(deps): update dependency lru-cache to v11 (@renovate[bot])
- [#6348](https://github.com/rollup/rollup/pull/6348): fix(deps): update swc monorepo (major) (@renovate[bot], @lukastaegert)
- [#6349](https://github.com/rollup/rollup/pull/6349): chore(deps): lock file maintenance (@renovate[bot], @lukastaegert)
- [#6350](https://github.com/rollup/rollup/pull/6350): fix: reset variable render names between outputs in the same generate (@barry3406, @lukastaegert)
- [#6351](https://github.com/rollup/rollup/pull/6351): chore(deps): update minor/patch updates (@renovate[bot])
- [#6352](https://github.com/rollup/rollup/pull/6352): chore(deps): update cross-platform-actions/action action to v1 (@renovate[bot])
- [#6353](https://github.com/rollup/rollup/pull/6353): chore(deps): update dependency lru-cache to v11 (@renovate[bot], @lukastaegert)
- [#6354](https://github.com/rollup/rollup/pull/6354): chore(deps): lock file maintenance (@renovate[bot])
- [#6355](https://github.com/rollup/rollup/pull/6355): chore(deps): lock file maintenance (@renovate[bot])
- [#6356](https://github.com/rollup/rollup/pull/6356): chore(deps): lock file maintenance (@renovate[bot])
- [#6358](https://github.com/rollup/rollup/pull/6358): chore: remove cross-env from devDeps (@K-tecchan)

## 4.60.1

_2026-03-30_

### Bug Fixes

- Resolve a situation where side effect imports could be dropped due to a caching issue (#6286)

### Pull Requests

- [#6286](https://github.com/rollup/rollup/pull/6286): fix: skip dropping side-effects on namespaceReexportsByName cache hit (#6274) (@littlegrayss, @TrickyPi)
- [#6317](https://github.com/rollup/rollup/pull/6317): chore(deps): pin dependencies (@renovate[bot], @lukastaegert)
- [#6318](https://github.com/rollup/rollup/pull/6318): chore(deps): update msys2/setup-msys2 digest to cafece8 (@renovate[bot], @lukastaegert)
- [#6319](https://github.com/rollup/rollup/pull/6319): chore(deps): update minor/patch updates (@renovate[bot], @lukastaegert)
- [#6320](https://github.com/rollup/rollup/pull/6320): chore(deps): pin dependency typescript to v5 (@renovate[bot], @lukastaegert)
- [#6321](https://github.com/rollup/rollup/pull/6321): chore(deps): update openharmony-rs/setup-ohos-sdk action to v1 (@renovate[bot], @lukastaegert)
- [#6322](https://github.com/rollup/rollup/pull/6322): fix(deps): update swc monorepo (major) (@renovate[bot], @lukastaegert)
- [#6323](https://github.com/rollup/rollup/pull/6323): chore(deps): lock file maintenance (@renovate[bot])
- [#6324](https://github.com/rollup/rollup/pull/6324): chore(deps): lock file maintenance (@renovate[bot], @lukastaegert)

## 4.60.0

_2026-03-22_

### Features

- Support source phase imports as long as they are external (#6279)

### Pull Requests

- [#6279](https://github.com/rollup/rollup/pull/6279): feat: external only Source Phase imports support (@guybedford, @lukastaegert)

## 4.59.1

_2026-03-21_

### Bug Fixes

- Fix a crash when using lazy dynamic imports with moduleSideEffects:false (#6306)

### Pull Requests

- [#6281](https://github.com/rollup/rollup/pull/6281): fix(deps): update minor/patch updates (@renovate[bot], @lukastaegert)
- [#6282](https://github.com/rollup/rollup/pull/6282): chore(deps): update github artifact actions (major) (@renovate[bot], @lukastaegert)
- [#6283](https://github.com/rollup/rollup/pull/6283): chore(deps): update dependency nyc to v18 (@renovate[bot], @lukastaegert)
- [#6284](https://github.com/rollup/rollup/pull/6284): fix(deps): update swc monorepo (major) (@renovate[bot])
- [#6285](https://github.com/rollup/rollup/pull/6285): chore(deps): lock file maintenance (@renovate[bot])
- [#6290](https://github.com/rollup/rollup/pull/6290): chore(deps): update minor/patch updates (@renovate[bot], @lukastaegert)
- [#6291](https://github.com/rollup/rollup/pull/6291): chore(deps): update dependency @shikijs/vitepress-twoslash to v4 (@renovate[bot])
- [#6292](https://github.com/rollup/rollup/pull/6292): chore(deps): lock file maintenance (@renovate[bot])
- [#6297](https://github.com/rollup/rollup/pull/6297): chore(deps): update minor/patch updates (@renovate[bot])
- [#6298](https://github.com/rollup/rollup/pull/6298): chore(deps): lock file maintenance (@renovate[bot])
- [#6299](https://github.com/rollup/rollup/pull/6299): chore(deps): lock file maintenance (@renovate[bot])
- [#6300](https://github.com/rollup/rollup/pull/6300): docs: update packagephobia link (@bluwy)
- [#6301](https://github.com/rollup/rollup/pull/6301): chore(deps): update dependency lint-staged to ^16.3.3 (@renovate[bot])
- [#6306](https://github.com/rollup/rollup/pull/6306): fix: fix chunk assignment for deoptimized module with dynamic import (@JoaoBrlt, @lukastaegert)
- [#6307](https://github.com/rollup/rollup/pull/6307): chore(deps): update minor/patch updates (@renovate[bot])
- [#6308](https://github.com/rollup/rollup/pull/6308): chore(deps): update dependency lru-cache to v11 (@renovate[bot])
- [#6309](https://github.com/rollup/rollup/pull/6309): chore(deps): update dependency vite to v8 (@renovate[bot])
- [#6310](https://github.com/rollup/rollup/pull/6310): chore(deps): lock file maintenance (@renovate[bot])
- [#6311](https://github.com/rollup/rollup/pull/6311): chore(deps): lock file maintenance (@renovate[bot])
- [#6312](https://github.com/rollup/rollup/pull/6312): chore(deps): lock file maintenance (@renovate[bot])

## 4.59.0

_2026-02-22_

### Features

- Throw when the generated bundle contains paths that would leave the output directory (#6276)

### Pull Requests

- [#6275](https://github.com/rollup/rollup/pull/6275): Validate bundle stays within output dir (@lukastaegert)

## 4.58.0

_2026-02-20_

### Features

- Also support `__NO_SIDE_EFFECTS__` annotation before variable declarations declaring function expressions (#6272)

### Pull Requests

- [#6256](https://github.com/rollup/rollup/pull/6256): docs: document PreRenderedChunk properties including isDynamicEntry and isImplicitEntry (@njg7194, @lukastaegert)
- [#6259](https://github.com/rollup/rollup/pull/6259): docs: Correct typo and improve sentence structure in docs for `output.experimentalMinChunkSize` (@millerick, @lukastaegert)
- [#6260](https://github.com/rollup/rollup/pull/6260): fix(deps): update rust crate swc_compiler_base to v47 (@renovate[bot], @lukastaegert)
- [#6261](https://github.com/rollup/rollup/pull/6261): fix(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#6262](https://github.com/rollup/rollup/pull/6262): Avoid unnecessary cloning of the code string (@lukastaegert)
- [#6263](https://github.com/rollup/rollup/pull/6263): fix(deps): update minor/patch updates (@renovate[bot], @lukastaegert)
- [#6265](https://github.com/rollup/rollup/pull/6265): chore(deps): lock file maintenance (@renovate[bot])
- [#6267](https://github.com/rollup/rollup/pull/6267): fix(deps): update minor/patch updates (@renovate[bot])
- [#6268](https://github.com/rollup/rollup/pull/6268): chore(deps): update dependency eslint-plugin-unicorn to v63 (@renovate[bot], @lukastaegert)
- [#6269](https://github.com/rollup/rollup/pull/6269): chore(deps): update dependency lru-cache to v11 (@renovate[bot])
- [#6270](https://github.com/rollup/rollup/pull/6270): chore(deps): lock file maintenance (@renovate[bot])
- [#6272](https://github.com/rollup/rollup/pull/6272): forward NO_SIDE_EFFECTS annotations to function expressions in variable declarations (@lukastaegert)

## 4.57.1

_2026-01-30_

### Bug Fixes

- Fix heap corruption issue in Windows (#6251)
- Ensure exports of a dynamic import are fully included when called from a try...catch (#6254)

### Pull Requests

- [#6251](https://github.com/rollup/rollup/pull/6251): fix: Isolate and cache `process.report.getReport()` calls in a child process for robust environment detection (@alan-agius4, @lukastaegert)
- [#6252](https://github.com/rollup/rollup/pull/6252): chore(deps): update dependency lru-cache to v11 (@renovate[bot])
- [#6253](https://github.com/rollup/rollup/pull/6253): chore(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#6254](https://github.com/rollup/rollup/pull/6254): Fully include dynamic imports in a try-catch (@lukastaegert)
- [#6255](https://github.com/rollup/rollup/pull/6255): chore(deps): lock file maintenance (@renovate[bot])

## 4.57.0

_2026-01-27_

### Features

- Add import attributes to all plugin hooks that did not provide them yet (#5700)
- Deprecate returning import attributes from `load` or `transform` hooks as that will no longer be supported with rollup 5 (#5700)

### Pull Requests

- [#5700](https://github.com/rollup/rollup/pull/5700): extend more hooks to include import attributes and add warnings (@TrickyPi, @lukastaegert)
- [#6243](https://github.com/rollup/rollup/pull/6243): fix(deps): update swc monorepo (major) (@renovate[bot], @lukastaegert)
- [#6244](https://github.com/rollup/rollup/pull/6244): fix(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#6245](https://github.com/rollup/rollup/pull/6245): chore(deps): lock file maintenance (@renovate[bot])
- [#6246](https://github.com/rollup/rollup/pull/6246): Refactor to reduce Rollup 5 upgrade diff (@lukastaegert)

## 4.56.0

_2026-01-22_

### Features

- Track object property inclusions of dynamic namespace members (#6230)

### Bug Fixes

- Handle methods that access dynamically imported namespace members via `this` (#6230)

### Pull Requests

- [#6230](https://github.com/rollup/rollup/pull/6230): Refine namespace handling (@lukastaegert)

## 4.55.3

_2026-01-21_

### Bug Fixes

- Fix JSX semicolon insert position in variable declarations (#6241)

### Pull Requests

- [#6241](https://github.com/rollup/rollup/pull/6241): Fix JSX semicolon insertion (@lukastaegert)

## 4.55.2

_2026-01-19_

### Bug Fixes

- Sort manual chunks by execution order to reduce circular dependency issues (#6240)

### Pull Requests

- [#6234](https://github.com/rollup/rollup/pull/6234): chore(deps): pin cross-platform-actions/action action to 492b0c8 (@renovate[bot])
- [#6235](https://github.com/rollup/rollup/pull/6235): chore(deps): update dependency globals to v17 (@renovate[bot], @lukastaegert)
- [#6236](https://github.com/rollup/rollup/pull/6236): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#6237](https://github.com/rollup/rollup/pull/6237): chore(deps): lock file maintenance (@renovate[bot])
- [#6239](https://github.com/rollup/rollup/pull/6239): fix(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#6240](https://github.com/rollup/rollup/pull/6240): Sort manual chunks by module execution order (@TrickyPi)

## 4.55.1

_2026-01-05_

### Bug Fixes

- Fix artifact reference for OpenBSD (#6231)

### Pull Requests

- [#6231](https://github.com/rollup/rollup/pull/6231): Fix OpenBSD artifacts and ensure OIDC is working (@lukastaegert)

## 4.55.0

_2026-01-05_

### Features

- Natively support ppc64 Linux Musl targets (#5997)
- Natively support loong64 Linux Musl targets (#5997)
- Natively support OpenBSD targets (#6224)

### Bug Fixes

- Prevent some cycles when using top-level-await (#6221)
- Warn when generating cycling manual chunks (#6225)

### Pull Requests

- [#5997](https://github.com/rollup/rollup/pull/5997): Add support for ppc64 & loong64 musl linux (@fossdd)
- [#6218](https://github.com/rollup/rollup/pull/6218): fix(deps): update swc monorepo (major) (@renovate[bot], @lukastaegert)
- [#6219](https://github.com/rollup/rollup/pull/6219): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#6220](https://github.com/rollup/rollup/pull/6220): chore(deps): lock file maintenance (@renovate[bot])
- [#6221](https://github.com/rollup/rollup/pull/6221): Handle TLA dynamic import cycles in chunkAssignment (@TrickyPi)
- [#6222](https://github.com/rollup/rollup/pull/6222): Apply to adjust the description of the command-line parameter 'rollup… (@image-gif, @lukastaegert)
- [#6223](https://github.com/rollup/rollup/pull/6223): Deduplicate CLI help file (@lukastaegert)
- [#6224](https://github.com/rollup/rollup/pull/6224): OpenBSD support (@edshot99, @lukastaegert)
- [#6225](https://github.com/rollup/rollup/pull/6225): Throw a warning for circular chunks (@TrickyPi)
- [#6226](https://github.com/rollup/rollup/pull/6226): fix(deps): update swc monorepo (major) (@renovate[bot])
- [#6227](https://github.com/rollup/rollup/pull/6227): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#6228](https://github.com/rollup/rollup/pull/6228): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#6229](https://github.com/rollup/rollup/pull/6229): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])

## 4.54.0

_2025-12-20_

### Features

- Enable tree-shaking for `Symbol.hasInstance`, `Symbol.dispose` and `Symbol.asyncDispose` properties if unused (#6046)

### Bug Fixes

- Ensure that well-known-Symbol-valued properties are not tree-shaken except in select cases (#6046)
- Ensure namespace properties are included when referenced only from a try-catch (#6216)

### Pull Requests

- [#6046](https://github.com/rollup/rollup/pull/6046): fix: correctly handle wellknown protocols (@cyyynthia, @lukastaegert)
- [#6201](https://github.com/rollup/rollup/pull/6201): chore(deps): update dependency lru-cache to v11 (@renovate[bot], @lukastaegert)
- [#6211](https://github.com/rollup/rollup/pull/6211): chore(deps): update msys2/setup-msys2 digest to 4f806de (@renovate[bot], @lukastaegert)
- [#6212](https://github.com/rollup/rollup/pull/6212): chore(deps): update actions/cache action to v5 (@renovate[bot])
- [#6213](https://github.com/rollup/rollup/pull/6213): chore(deps): update github artifact actions (major) (@renovate[bot])
- [#6214](https://github.com/rollup/rollup/pull/6214): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#6215](https://github.com/rollup/rollup/pull/6215): chore(deps): lock file maintenance (@renovate[bot])
- [#6216](https://github.com/rollup/rollup/pull/6216): fix: include namespace variable paths during try-catch deoptimization (@schwing)

## 4.53.5

_2025-12-16_

### Bug Fixes

- Fix wrong semicolon insertion position when using JSX (#6206)
- Generate spec-compliant sourcemaps when sources content is excluded (#6196)

### Pull Requests

- [#6196](https://github.com/rollup/rollup/pull/6196): fix: set sourcesContent to undefined instead of null when excluding sources content (@TrickyPi)
- [#6206](https://github.com/rollup/rollup/pull/6206): Fix semicolon order in JSX (@TrickyPi)

## 4.53.4

_2025-12-15_

### Bug Fixes

- Ensure `Symbol.dispose` and `Symbol.asyncDispose` properties are never removed with `(await) using` declarations. (#6209)

### Pull Requests

- [#6185](https://github.com/rollup/rollup/pull/6185): chore(deps): update dependency @inquirer/prompts to v8 (@renovate[bot], @lukastaegert)
- [#6186](https://github.com/rollup/rollup/pull/6186): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#6187](https://github.com/rollup/rollup/pull/6187): chore(deps): lock file maintenance (@renovate[bot])
- [#6188](https://github.com/rollup/rollup/pull/6188): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#6190](https://github.com/rollup/rollup/pull/6190): Fix syntax error in manualChunks example (@jonnyeom)
- [#6194](https://github.com/rollup/rollup/pull/6194): chore(deps): update actions/checkout action to v6 (@renovate[bot])
- [#6195](https://github.com/rollup/rollup/pull/6195): fix(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#6202](https://github.com/rollup/rollup/pull/6202): fix(deps): update swc monorepo (major) (@renovate[bot])
- [#6203](https://github.com/rollup/rollup/pull/6203): fix(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#6209](https://github.com/rollup/rollup/pull/6209): Do not tree-shake handlers for "using" (@lukastaegert)

## 4.53.3

_2025-11-19_

### Bug Fixes

- Fix an error where too many modules where flagged for having an unused external import (#6182)
- Fix an error where an assignment was wrongly tree-shaken when mutating it (#6183)

### Pull Requests

- [#6171](https://github.com/rollup/rollup/pull/6171): Add test-install CI job to test packaging, installation and importing of rollup package (@antoninkriz, @lukastaegert)
- [#6174](https://github.com/rollup/rollup/pull/6174): Re-enable TypeScript test (@lukastaegert)
- [#6180](https://github.com/rollup/rollup/pull/6180): fix(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#6182](https://github.com/rollup/rollup/pull/6182): Tracing the importers chain for exported variables in external module (@TrickyPi, @lukastaegert)
- [#6183](https://github.com/rollup/rollup/pull/6183): Check if left side is included when checking if assigning to an assignment has side effects (@lukastaegert)

## 4.53.2

_2025-11-10_

### Bug Fixes

- Do not throw when using invalid escape sequences in template literals (#6177)

### Pull Requests

- [#6177](https://github.com/rollup/rollup/pull/6177): handle TemplateElement with null cooked value (@TrickyPi)

## 4.53.1

_2025-11-07_

### Bug Fixes

- Fix install script (#6172)

### Pull Requests

- [#6172](https://github.com/rollup/rollup/pull/6172): fix: move patch-package from postinstall to prepare script (@mshima)

## 4.53.0

_2025-11-07_

### Features

- Improve rendering performance by caching generated variable names (#5947)

### Pull Requests

- [#5947](https://github.com/rollup/rollup/pull/5947): refactor: store safe variable names in cache for subsequent usage (@Aslemammad, @lukastaegert, @Service account user)
- [#6149](https://github.com/rollup/rollup/pull/6149): chore(deps): update dependency vite to v7.1.11 [security] (@renovate[bot], @Service account user)
- [#6151](https://github.com/rollup/rollup/pull/6151): fix(deps): update swc monorepo (major) (@renovate[bot], @Service account user)
- [#6152](https://github.com/rollup/rollup/pull/6152): fix(deps): lock file maintenance minor/patch updates (@renovate[bot], @Service account user)
- [#6153](https://github.com/rollup/rollup/pull/6153): chore(deps): lock file maintenance minor/patch updates (@renovate[bot], @Service account user)
- [#6155](https://github.com/rollup/rollup/pull/6155): Fix tests: Do not swallow warnings for multi-format tests (@lukastaegert, @Service account user)
- [#6159](https://github.com/rollup/rollup/pull/6159): chore(deps): update dependency eslint-plugin-unicorn to v62 (@renovate[bot])
- [#6160](https://github.com/rollup/rollup/pull/6160): chore(deps): update github artifact actions (major) (@renovate[bot])
- [#6161](https://github.com/rollup/rollup/pull/6161): fix(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#6164](https://github.com/rollup/rollup/pull/6164): chore(deps): update dependency @rollup/plugin-alias to v6 (@renovate[bot])
- [#6165](https://github.com/rollup/rollup/pull/6165): chore(deps): update dependency @rollup/plugin-commonjs to v29 (@renovate[bot])
- [#6166](https://github.com/rollup/rollup/pull/6166): fix(deps): update swc monorepo (major) (@renovate[bot], @lukastaegert)
- [#6167](https://github.com/rollup/rollup/pull/6167): chore(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)

## 4.52.5

_2025-10-18_

### Bug Fixes

- Always produce valid UUIDs as debugIds in sourcemaps (#6144)

### Pull Requests

- [#6135](https://github.com/rollup/rollup/pull/6135): chore(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#6140](https://github.com/rollup/rollup/pull/6140): chore(deps): update peter-evans/create-or-update-comment action to v5 (@renovate[bot])
- [#6141](https://github.com/rollup/rollup/pull/6141): chore(deps): update peter-evans/find-comment action to v4 (@renovate[bot])
- [#6142](https://github.com/rollup/rollup/pull/6142): fix(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#6143](https://github.com/rollup/rollup/pull/6143): chore: eslint enable concurrency option (@btea)
- [#6144](https://github.com/rollup/rollup/pull/6144): fix: generation of debugIDs with invalid length (@pablomatiasgomez, @lukastaegert)
- [#6146](https://github.com/rollup/rollup/pull/6146): chore(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#6147](https://github.com/rollup/rollup/pull/6147): chore(deps): update actions/setup-node action to v6 (@renovate[bot])

## 4.52.4

_2025-10-03_

### Bug Fixes

- Fix an issue where the wrong branch of nullish coalescing was picked (#6133)

### Pull Requests

- [#6128](https://github.com/rollup/rollup/pull/6128): Enable npm OIDC publishing (@lukastaegert)
- [#6133](https://github.com/rollup/rollup/pull/6133): Correct nullish coalescing branch resolution for symbol left value (@TrickyPi)
- [#6134](https://github.com/rollup/rollup/pull/6134): fix(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)

## 4.52.3

_2025-09-27_

### Bug Fixes

- Fix check in native loader for environments that do not support reports (#6123)

### Pull Requests

- [#6123](https://github.com/rollup/rollup/pull/6123): fix(native-loader): safely handle report.getReport() on Termux/Android (@Jobians, @lukastaegert)
- [#6124](https://github.com/rollup/rollup/pull/6124): chore(deps): pin msys2/setup-msys2 action to fb197b7 (@renovate[bot])
- [#6125](https://github.com/rollup/rollup/pull/6125): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#6126](https://github.com/rollup/rollup/pull/6126): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])

## 4.52.2

_2025-09-23_

### Bug Fixes

- Fix Android build crashing due to failed dlopen (#6109)

### Pull Requests

- [#6109](https://github.com/rollup/rollup/pull/6109): fix(rust): use prebuilt std when it is available (@cyyynthia)

## 4.52.1

_2025-09-23_

### Bug Fixes

- Opt-out of dynamic import optimization when using top-level await to effectively prevent deadlocks (#6121)

### Pull Requests

- [#6121](https://github.com/rollup/rollup/pull/6121): Simplify top-level await deadlock prevention (@lukastaegert)

## 4.52.0

_2025-09-19_

### Features

- Add option `output.onlyExplicitManualChunks` to turn off merging additional dependencies into manual chunks (#6087)
- Add support for x86_64-pc-windows-gnu platform (#6110)

### Pull Requests

- [#6087](https://github.com/rollup/rollup/pull/6087): fix: manualChunks and non manualChunks shared dependencies are merged with the first manualChunk encountered alphabetically (@maiieul)
- [#6110](https://github.com/rollup/rollup/pull/6110): Add support x86_64-pc-windows-gnu (@lsq, @lukastaegert)
- [#6118](https://github.com/rollup/rollup/pull/6118): Automatically remove REPL artefacts label from PRs (@lukastaegert)

## 4.51.0

_2025-09-19_

### Features

- Support ROLLUP_FILE_URL_OBJ placeholder to inject file URLs into the generated code (#6108)

### Bug Fixes

- Improve OpenHarmony build to work in more situations (#6115)

### Pull Requests

- [#6108](https://github.com/rollup/rollup/pull/6108): feat: support ROLLUP_FILE_URL_OBJ for URL object instead of string (@guybedford, @lukastaegert)
- [#6112](https://github.com/rollup/rollup/pull/6112): Disable Cargo cache for Android (@lukastaegert)
- [#6113](https://github.com/rollup/rollup/pull/6113): fix(deps): update rust crate swc_compiler_base to v35 (@renovate[bot])
- [#6114](https://github.com/rollup/rollup/pull/6114): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#6115](https://github.com/rollup/rollup/pull/6115): Disable local_dynamic_tls for OpenHarmony (@hqzing)
- [#6116](https://github.com/rollup/rollup/pull/6116): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#6117](https://github.com/rollup/rollup/pull/6117): chore(deps): lock file maintenance (@renovate[bot])

## 4.50.2

_2025-09-15_

### Bug Fixes

- Resolve an issue where unused destructured array pattern declarations would conflict with included variables (#6100)

### Pull Requests

- [#6100](https://github.com/rollup/rollup/pull/6100): Tree-shake un-included elements in array pattern (@TrickyPi)
- [#6102](https://github.com/rollup/rollup/pull/6102): chore(deps): update actions/setup-node action to v5 (@renovate[bot])
- [#6103](https://github.com/rollup/rollup/pull/6103): chore(deps): update dependency eslint-plugin-unicorn to v61 (@renovate[bot])
- [#6104](https://github.com/rollup/rollup/pull/6104): fix(deps): update swc monorepo (major) (@renovate[bot])
- [#6105](https://github.com/rollup/rollup/pull/6105): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#6107](https://github.com/rollup/rollup/pull/6107): Improve CI stability (@lukastaegert)

## 4.50.1

_2025-09-07_

### Bug Fixes

- Resolve a situation where a destructuring default value was removed (#6090)

### Pull Requests

- [#6088](https://github.com/rollup/rollup/pull/6088): feat(www): shorter repl shareables (@cyyynthia, @lukastaegert)
- [#6090](https://github.com/rollup/rollup/pull/6090): Call includeNode for self or children nodes in includeDestructuredIfNecessary (@TrickyPi)
- [#6091](https://github.com/rollup/rollup/pull/6091): fix(deps): update rust crate swc_compiler_base to v33 (@renovate[bot])
- [#6092](https://github.com/rollup/rollup/pull/6092): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#6094](https://github.com/rollup/rollup/pull/6094): perf: replace startsWith with strict equality (@btea)

## 4.50.0

_2025-08-31_

### Features

- Support openharmony-arm64 platform (#6081)

### Bug Fixes

- Fix loading of extensionless imports in config files (#6084)

### Pull Requests

- [#6081](https://github.com/rollup/rollup/pull/6081): Add support for openharmony-arm64 platform (@hqzing, @lukastaegert)
- [#6084](https://github.com/rollup/rollup/pull/6084): Return null to defer to the default resolution behavior (@TrickyPi)

## 4.49.0

_2025-08-27_

### Features

- Allow config plugins to resolve imports first before deciding whether to treat them as external (#6038)

### Pull Requests

- [#6038](https://github.com/rollup/rollup/pull/6038): feat: Run external check in `cli/run/loadConfigFile.ts` as last in order to allow handling of e.g. workspace package imports in TS monorepos correctly (@stazz, @TrickyPi)
- [#6082](https://github.com/rollup/rollup/pull/6082): Improve build pipeline performance (@lukastaegert)

## 4.48.1

_2025-08-25_

### Bug Fixes

- Correctly ignore white-space in JSX strings around line-breaks (#6051)

### Pull Requests

- [#6051](https://github.com/rollup/rollup/pull/6051): fix: handle whitespace according to JSX common practice (@cyyynthia)
- [#6078](https://github.com/rollup/rollup/pull/6078): build: optimize pipeline take two (@cyyynthia)

## 4.48.0

_2025-08-23_

### Features

- If configured, also keep unparseable import attributes of external dynamic imports in the output(#6071)

### Bug Fixes

- Ensure variables referenced in non-removed import attributes are included (#6071)

### Pull Requests

- [#6071](https://github.com/rollup/rollup/pull/6071): Keep attributes for external dynamic imports (@TrickyPi)
- [#6079](https://github.com/rollup/rollup/pull/6079): fix(deps): update swc monorepo (major) (@renovate[bot])
- [#6080](https://github.com/rollup/rollup/pull/6080): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])

## 4.47.1

_2025-08-21_

### Bug Fixes

- Revert build process changes to investigate issues (#6077)

### Pull Requests

- [#6077](https://github.com/rollup/rollup/pull/6077): Revert "build: aggressively optimize wasm build, improve pipeline (#6053)" (@lukastaegert)

## 4.47.0

_2025-08-21_

### Features

- Aggressively reduce WASM build size (#6053)

### Bug Fixes

- Fix illegal instruction error on Android ARM platforms (#6072)
- Allow to pass explicit `undefined` for optional fields in Rollup types (#6061)

### Pull Requests

- [#6053](https://github.com/rollup/rollup/pull/6053): build: aggressively optimize wasm build, improve pipeline (@cyyynthia)
- [#6061](https://github.com/rollup/rollup/pull/6061): fix(types): add support for exactOptionalPropertyTypes (@remcohaszing, @lukastaegert)
- [#6072](https://github.com/rollup/rollup/pull/6072): build(rust): mimalloc-safe/no_opt_arch on aarch64 (@cyyynthia)

## 4.46.4

_2025-08-20_

### Bug Fixes

- Do not omit synthetic namespaces when only accessed via `in` operator (#6052)

### Pull Requests

- [#6052](https://github.com/rollup/rollup/pull/6052): fix: don't optimize `in` with `syntheticNamedExports` (@hi-ogawa)
- [#6074](https://github.com/rollup/rollup/pull/6074): Update transitive dependency to fix audit (@lukastaegert)

## 4.46.3

_2025-08-18_

### Bug Fixes

- Resolve illegal instruction error on arm64 architectures (#6055)
- Resolve sourcemap generation performance regression (#6057)

### Pull Requests

- [#6043](https://github.com/rollup/rollup/pull/6043): Avoid `generated by` comment diff on Windows (@sapphi-red)
- [#6048](https://github.com/rollup/rollup/pull/6048): chore(deps): update dependency cross-env to v10 (@renovate[bot], @lukastaegert)
- [#6049](https://github.com/rollup/rollup/pull/6049): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#6055](https://github.com/rollup/rollup/pull/6055): Fix illegal instruction error on arm64 by enabling `no_opt_arch` feature for mimalloc-safe (@sapphi-red)
- [#6057](https://github.com/rollup/rollup/pull/6057): fix: tweak the fallback logic for tracing segment (@TrickyPi, @lukastaegert)
- [#6062](https://github.com/rollup/rollup/pull/6062): docs: update Rust toolchain instructions (@situ2001, @lukastaegert)
- [#6063](https://github.com/rollup/rollup/pull/6063): fix(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#6067](https://github.com/rollup/rollup/pull/6067): chore(deps): update actions/checkout action to v5 (@renovate[bot], @lukastaegert)
- [#6068](https://github.com/rollup/rollup/pull/6068): chore(deps): update actions/download-artifact action to v5 (@renovate[bot])
- [#6069](https://github.com/rollup/rollup/pull/6069): fix(deps): update rust crate swc_compiler_base to v31 (@renovate[bot], @lukastaegert)

## 4.46.2

_2025-07-29_

### Bug Fixes

- Fix in-operator handling for external namespace and when the left side cannot be analyzed (#6041)

### Pull Requests

- [#6041](https://github.com/rollup/rollup/pull/6041): Correct the logic of include in BinaryExpression and don't optimize external references away (@TrickyPi, @cyyynthia, @lukastaegert)

## 4.46.1

_2025-07-28_

### Bug Fixes

- Do not fail when using the `in` operator on external namespaces (#6036)

### Pull Requests

- [#6036](https://github.com/rollup/rollup/pull/6036): disables optimization for external namespace when using the in operator (@TrickyPi)

## 4.46.0

_2025-07-27_

### Features

- Optimize `in` checks on namespaces to keep them treeshake-able (#6029)

### Pull Requests

- [#5991](https://github.com/rollup/rollup/pull/5991): feat: update linux-loongarch64-gnu (@wojiushixiaobai, @lukastaegert)
- [#6029](https://github.com/rollup/rollup/pull/6029): feat: optimize `in` checks on namespaces to keep them treeshake-able (@cyyynthia, @lukastaegert)
- [#6033](https://github.com/rollup/rollup/pull/6033): fix(deps): update swc monorepo (major) (@renovate[bot], @lukastaegert)

## 4.45.3

_2025-07-26_

### Bug Fixes

- Do not fail build if a const is reassigned but warn instead (#6020)
- Fail with a helpful error message if an exported binding is not defined (#6023)

### Pull Requests

- [#6014](https://github.com/rollup/rollup/pull/6014): chore(deps): update dependency @vue/language-server to v3 (@renovate[bot])
- [#6015](https://github.com/rollup/rollup/pull/6015): chore(deps): update dependency vue-tsc to v3 (@renovate[bot], @lukastaegert)
- [#6016](https://github.com/rollup/rollup/pull/6016): fix(deps): update swc monorepo (major) (@renovate[bot], @lukastaegert)
- [#6017](https://github.com/rollup/rollup/pull/6017): fix(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#6020](https://github.com/rollup/rollup/pull/6020): Make const reassignments only a warning (@lukastaegert)
- [#6023](https://github.com/rollup/rollup/pull/6023): Throw descriptive error message for used export is not defined (@TrickyPi)
- [#6027](https://github.com/rollup/rollup/pull/6027): feat: upgrade to NAPI-RS 3 stable (@Brooooooklyn)
- [#6028](https://github.com/rollup/rollup/pull/6028): Update eslint-plugin-unicorn to resolve vulnerability (@lukastaegert)
- [#6034](https://github.com/rollup/rollup/pull/6034): fix(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)

## 4.45.1

_2025-07-15_

### Bug Fixes

- Resolve crash when using certain conditional expressions (#6009)

### Pull Requests

- [#6009](https://github.com/rollup/rollup/pull/6009): Add hasDeoptimizedCache flag for ConditionalExpression (@TrickyPi)

## 4.45.0

_2025-07-12_

### Features

- Improve tree-shaking when both branches of a conditional expression return the same boolean value (#6000)
- In environments that support both CJS and ESM, prefer the ESM build of Rollup (#6005)

### Bug Fixes

- Ensure static blocks do not prevent tree-shaking if they access `this` (#6001)

### Pull Requests

- [#6000](https://github.com/rollup/rollup/pull/6000): feat: improve get literal value for conditional expression (@ahabhgk, @lukastaegert)
- [#6001](https://github.com/rollup/rollup/pull/6001): Correct the parent scope for static blocks (@TrickyPi, @lukastaegert)
- [#6005](https://github.com/rollup/rollup/pull/6005): fix: export field order prefer esm (@DylanPiercey)

## 4.44.2

_2025-07-04_

### Bug Fixes

- Correctly handle `@__PURE__` annotations after `new` keyword (#5998)
- Generate correct source mapping for closing braces of block statements (#5999)

### Pull Requests

- [#5998](https://github.com/rollup/rollup/pull/5998): Support `@__PURE__` when nested after new in constructor invocations (@TrickyPi)
- [#5999](https://github.com/rollup/rollup/pull/5999): Add location info for closing brace of block statement (@TrickyPi)
- [#6002](https://github.com/rollup/rollup/pull/6002): chore(deps): update dependency vite to v7 (@renovate[bot], @lukastaegert)
- [#6004](https://github.com/rollup/rollup/pull/6004): fix(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)

## 4.44.1

_2025-06-26_

### Bug Fixes

- Reinstate maxParallelFileOps limit of 1000 to resolve the issue for some (#5992)

### Pull Requests

- [#5988](https://github.com/rollup/rollup/pull/5988): fix(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#5992](https://github.com/rollup/rollup/pull/5992): Set maxParallelFileOps to 1000 (@lukastaegert)

## 4.44.0

_2025-06-19_

### Features

- Remove limit on `maxParallelFileOps` as this could break watch mode with the commonjs plugin (#5986)

### Bug Fixes

- Provide better source mappings when coarse intermediate maps are used (#5985)

### Pull Requests

- [#5984](https://github.com/rollup/rollup/pull/5984): fix(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#5985](https://github.com/rollup/rollup/pull/5985): Improve approximation of coarse sourcemap segments (@TrickyPi)
- [#5986](https://github.com/rollup/rollup/pull/5986): Remove limit on max parallel file ops (@lukastaegert)

## 4.43.0

_2025-06-11_

### Features

- Provide new `fs` option and `this.fs` API to replace file system (#5944)

### Pull Requests

- [#5944](https://github.com/rollup/rollup/pull/5944): feat(options): Add an option for overriding the file system module in the JS API (@EggDice, @lukastaegert)

## 4.42.0

_2025-06-06_

### Features

- Add option to allow the input to be located in the output in watch mode (#5966)

### Pull Requests

- [#5966](https://github.com/rollup/rollup/pull/5966): feat: watch mode add `allowInputInsideOutputPath` option (@btea, @lukastaegert)

## 4.41.2

_2025-06-06_

### Bug Fixes

- Detect named export usages in dynamic imports with `then` and non-arrow function expressions (#5977)
- Do not replace usages of constant variables with their values for readability (#5968)

### Pull Requests

- [#5968](https://github.com/rollup/rollup/pull/5968): fix: preserve constant identifiers in unary expressions instead of magic numbers (@OmkarJ13, @lukastaegert)
- [#5969](https://github.com/rollup/rollup/pull/5969): chore(deps): update dependency yargs-parser to v22 (@renovate[bot], @lukastaegert)
- [#5970](https://github.com/rollup/rollup/pull/5970): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5971](https://github.com/rollup/rollup/pull/5971): chore(deps): lock file maintenance (@renovate[bot])
- [#5976](https://github.com/rollup/rollup/pull/5976): Update README.md (@ftlno, @lukastaegert)
- [#5977](https://github.com/rollup/rollup/pull/5977): fix: consider function expression in thenable when tree-shaking dynamic imports (@TrickyPi)
- [#5981](https://github.com/rollup/rollup/pull/5981): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5982](https://github.com/rollup/rollup/pull/5982): Debug/fix watch pipeline (@lukastaegert)

## 4.41.1

_2025-05-24_

### Bug Fixes

- If a plugin calls `this.resolve` with `skipSelf: true`, subsequent calls when handling this by the same plugin with same parameters will return `null` to avoid infinite recursions (#5945)

### Pull Requests

- [#5945](https://github.com/rollup/rollup/pull/5945): Avoid recursively calling a plugin's resolveId hook with same id and importer (@younggglcy, @lukastaegert)
- [#5963](https://github.com/rollup/rollup/pull/5963): fix(deps): update swc monorepo (major) (@renovate[bot])
- [#5964](https://github.com/rollup/rollup/pull/5964): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])

## 4.41.0

_2025-05-18_

### Features

- Detect named exports in more dynamic import scenarios (#5954)

### Pull Requests

- [#5949](https://github.com/rollup/rollup/pull/5949): ci: use node 24 (@btea, @lukastaegert)
- [#5951](https://github.com/rollup/rollup/pull/5951): chore(deps): update dependency pretty-bytes to v7 (@renovate[bot])
- [#5952](https://github.com/rollup/rollup/pull/5952): fix(deps): update swc monorepo (major) (@renovate[bot], @lukastaegert)
- [#5953](https://github.com/rollup/rollup/pull/5953): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5954](https://github.com/rollup/rollup/pull/5954): enhance tree-shaking for dynamic imports (@TrickyPi, @renovate[bot], @lukastaegert)
- [#5957](https://github.com/rollup/rollup/pull/5957): chore(deps): update dependency lint-staged to v16 (@renovate[bot], @lukastaegert)
- [#5958](https://github.com/rollup/rollup/pull/5958): fix(deps): update rust crate swc_compiler_base to v20 (@renovate[bot], @lukastaegert)
- [#5959](https://github.com/rollup/rollup/pull/5959): fix(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#5960](https://github.com/rollup/rollup/pull/5960): Use spawn to run CLI tests (@lukastaegert)

## 4.40.2

_2025-05-06_

### Bug Fixes

- Create correct IIFE/AMD/UMD bundles when using a mutable default export (#5934)
- Fix execution order when using top-level await for dynamic imports with inlineDynamicImports (#5937)
- Throw when the output is watched in watch mode (#5939)

### Pull Requests

- [#5934](https://github.com/rollup/rollup/pull/5934): fix(exports): avoid "exports is not defined" `ReferenceError` (@dasa)
- [#5937](https://github.com/rollup/rollup/pull/5937): consider TLA imports have higher execution priority (@TrickyPi)
- [#5939](https://github.com/rollup/rollup/pull/5939): fix: watch mode input should not be an output subpath (@btea)
- [#5940](https://github.com/rollup/rollup/pull/5940): chore(deps): update dependency vite to v6.3.4 [security] (@renovate[bot])
- [#5941](https://github.com/rollup/rollup/pull/5941): chore(deps): update dependency eslint-plugin-unicorn to v59 (@renovate[bot])
- [#5942](https://github.com/rollup/rollup/pull/5942): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5943](https://github.com/rollup/rollup/pull/5943): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])

## 4.40.1

_2025-04-28_

### Bug Fixes

- Limit hash size for asset file names to the supported 21 (#5921)
- Do not inline user-defined entry chunks or chunks with explicit file name (#5923)
- Avoid top-level-await cycles when non-entry chunks use top-level await (#5930)
- Expose package.json via exports (#5931)

### Pull Requests

- [#5921](https://github.com/rollup/rollup/pull/5921): fix(assetFileNames): reduce max hash size to 21 (@shulaoda)
- [#5923](https://github.com/rollup/rollup/pull/5923): fix: generate the separate chunk for the entry module with explicated chunk filename or name (@TrickyPi)
- [#5926](https://github.com/rollup/rollup/pull/5926): fix(deps): update rust crate swc_compiler_base to v18 (@renovate[bot])
- [#5927](https://github.com/rollup/rollup/pull/5927): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5928](https://github.com/rollup/rollup/pull/5928): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5930](https://github.com/rollup/rollup/pull/5930): Avoid chunks TLA dynamic import circular when TLA dynamic import used in non-entry modules (@TrickyPi)
- [#5931](https://github.com/rollup/rollup/pull/5931): chore: add new `./package.json` entry (@JounQin, @lukastaegert)
- [#5936](https://github.com/rollup/rollup/pull/5936): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])

## 4.40.0

_2025-04-12_

### Features

- Only show `eval` warnings on first render and only when the call is not tree-shaken (#5892)
- Tree-shake non-included dynamic import members when the handler just maps to one named export (#5898)

### Bug Fixes

- Consider dynamic imports nested within top-level-awaited dynamic import expressions to be awaited as well (#5900)
- Fix namespace rendering when tree-shaking is disabled (#5908)
- When using multiple transform hook filters, all of them need to be satisfied together (#5909)

### Pull Requests

- [#5892](https://github.com/rollup/rollup/pull/5892): Warn when eval or namespace calls are rendered, not when they are parsed (@SunsetFi, @lukastaegert)
- [#5898](https://github.com/rollup/rollup/pull/5898): feat: treeshake dynamic import chained member expression (@privatenumber, @lukastaegert)
- [#5900](https://github.com/rollup/rollup/pull/5900): consider the dynamic import within a TLA call expression as a TLA import (@TrickyPi)
- [#5904](https://github.com/rollup/rollup/pull/5904): fix(deps): update swc monorepo (major) (@renovate[bot])
- [#5905](https://github.com/rollup/rollup/pull/5905): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5908](https://github.com/rollup/rollup/pull/5908): Fix `treeshake: false` breaking destructured namespace imports (@Skn0tt)
- [#5909](https://github.com/rollup/rollup/pull/5909): Correct the behavior when multiple transform filter options are specified (@sapphi-red)
- [#5915](https://github.com/rollup/rollup/pull/5915): chore(deps): update dependency @types/picomatch to v4 (@renovate[bot])
- [#5916](https://github.com/rollup/rollup/pull/5916): fix(deps): update rust crate swc_compiler_base to v17 (@renovate[bot])
- [#5917](https://github.com/rollup/rollup/pull/5917): chore(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#5918](https://github.com/rollup/rollup/pull/5918): chore(deps): update dependency vite to v6.2.6 [security] (@renovate[bot], @lukastaegert)

## 4.39.0

_2025-04-02_

### Features

- Do not create separate facade chunks if a chunk would contain several entry modules that allow export extension if there are no export name conflicts (#5891)

### Bug Fixes

- Mark the `id` property as optional in the filter for the `resolveId` hook (#5896)

### Pull Requests

- [#5891](https://github.com/rollup/rollup/pull/5891): chunk: merge allow-extension modules (@wmertens, @lukastaegert)
- [#5893](https://github.com/rollup/rollup/pull/5893): chore(deps): update dependency vite to v6.2.4 [security] (@renovate[bot])
- [#5896](https://github.com/rollup/rollup/pull/5896): fix: resolveId id filter is optional (@sapphi-red)

## 4.38.0

_2025-03-29_

### Features

- Support `.filter` option in `resolveId`, `load` and `transform` hooks (#5882)

### Pull Requests

- [#5882](https://github.com/rollup/rollup/pull/5882): Add support for hook filters (@sapphi-red)
- [#5894](https://github.com/rollup/rollup/pull/5894): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5895](https://github.com/rollup/rollup/pull/5895): chore(deps): update dependency eslint-plugin-unicorn to v58 (@renovate[bot])

## 4.37.0

_2025-03-23_

### Features

- Support Musl Linux on Riscv64 architectures (#5726)
- Handles class decorators placed before the `export` keyword (#5871)

### Bug Fixes

- Log Rust panic messages to the console when using the WASM build (#5875)

### Pull Requests

- [#5726](https://github.com/rollup/rollup/pull/5726): Add support for linux riscv64 musl (@fossdd, @leso-kn)
- [#5871](https://github.com/rollup/rollup/pull/5871): feat: support decorators before or after export (@TrickyPi)
- [#5875](https://github.com/rollup/rollup/pull/5875): capture Rust panic messages and output them to the console. (@luyahan, @lukastaegert)
- [#5883](https://github.com/rollup/rollup/pull/5883): Pin digest of 3rd party actions (@re-taro)
- [#5885](https://github.com/rollup/rollup/pull/5885): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])

## 4.36.0

_2025-03-17_

### Features

- Extend `renderDynamicImport` hook to provide information about static dependencies of the imported module (#5870)
- Export several additional types used by Vite (#5879)

### Bug Fixes

- Do not merge chunks if that would create a top-level await cycle between chunks (#5843)

### Pull Requests

- [#5843](https://github.com/rollup/rollup/pull/5843): avoiding top level await circular (@TrickyPi, @lukastaegert)
- [#5870](https://github.com/rollup/rollup/pull/5870): draft for extended renderDynamicImport hook (@iczero, @lukastaegert)
- [#5876](https://github.com/rollup/rollup/pull/5876): Update axios overrides to 1.8.2 (@vadym-khodak)
- [#5877](https://github.com/rollup/rollup/pull/5877): chore(deps): update dependency eslint-plugin-vue to v10 (@renovate[bot])
- [#5878](https://github.com/rollup/rollup/pull/5878): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5879](https://github.com/rollup/rollup/pull/5879): fix: export types (@sxzz)

## 4.35.0

_2025-03-08_

### Features

- Pass build errors to the closeBundle hook (#5867)

### Pull Requests

- [#5852](https://github.com/rollup/rollup/pull/5852): chore(deps): update dependency eslint-plugin-unicorn to v57 (@renovate[bot], @lukastaegert)
- [#5862](https://github.com/rollup/rollup/pull/5862): fix(deps): update swc monorepo (major) (@renovate[bot], @lukastaegert)
- [#5867](https://github.com/rollup/rollup/pull/5867): feat(5858): make closeBundle hook receive the last error (@GauBen)
- [#5872](https://github.com/rollup/rollup/pull/5872): chore(deps): update dependency builtin-modules to v5 (@renovate[bot])
- [#5873](https://github.com/rollup/rollup/pull/5873): chore(deps): update uraimo/run-on-arch-action action to v3 (@renovate[bot])
- [#5874](https://github.com/rollup/rollup/pull/5874): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])

## 4.34.9

_2025-03-01_

### Bug Fixes

- Support JSX modes in WASM (#5866)
- Allow the CustomPluginOptions to be extended (#5850)

### Pull Requests

- [#5850](https://github.com/rollup/rollup/pull/5850): Revert CustomPluginOptions to be an interface (@sapphi-red, @lukastaegert)
- [#5851](https://github.com/rollup/rollup/pull/5851): Javascript to JavaScript (@dasa, @lukastaegert)
- [#5853](https://github.com/rollup/rollup/pull/5853): chore(deps): update dependency pinia to v3 (@renovate[bot])
- [#5854](https://github.com/rollup/rollup/pull/5854): fix(deps): update swc monorepo (major) (@renovate[bot])
- [#5855](https://github.com/rollup/rollup/pull/5855): fix(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#5860](https://github.com/rollup/rollup/pull/5860): chore(deps): update dependency @shikijs/vitepress-twoslash to v3 (@renovate[bot])
- [#5861](https://github.com/rollup/rollup/pull/5861): chore(deps): update dependency globals to v16 (@renovate[bot])
- [#5863](https://github.com/rollup/rollup/pull/5863): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5864](https://github.com/rollup/rollup/pull/5864): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5866](https://github.com/rollup/rollup/pull/5866): Add jsx parameter to parseAsync in native.wasm.js (@TrickyPi)

## 4.34.8

_2025-02-17_

### Bug Fixes

- Do not make assumptions about the value of nested paths in logical expressions if the expression cannot be simplified (#5846)

### Pull Requests

- [#5846](https://github.com/rollup/rollup/pull/5846): return UnknownValue if the usedbranch is unkown and the path is not empty (@TrickyPi)

## 4.34.7

_2025-02-14_

### Bug Fixes

- Ensure that calls to parameters are included correctly when using try-catch deoptimization (#5842)

### Pull Requests

- [#5840](https://github.com/rollup/rollup/pull/5840): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5842](https://github.com/rollup/rollup/pull/5842): Fix prop inclusion with try-catch-deoptimization (@lukastaegert)

## 4.34.6

_2025-02-07_

### Bug Fixes

- Retain "void 0" in the output for smaller output and fewer surprises (#5838)

### Pull Requests

- [#5835](https://github.com/rollup/rollup/pull/5835): fix(deps): update swc monorepo (major) (@renovate[bot], @lukastaegert)
- [#5838](https://github.com/rollup/rollup/pull/5838): replace undefined with void 0 for operator void (@TrickyPi)

## 4.34.5

_2025-02-07_

### Bug Fixes

- Ensure namespace reexports always include all properties of all exports (#5837)

### Pull Requests

- [#5836](https://github.com/rollup/rollup/pull/5836): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5837](https://github.com/rollup/rollup/pull/5837): Include all paths of reexports if namespace is used (@lukastaegert)

## 4.34.4

_2025-02-05_

### Bug Fixes

- Do not tree-shake properties if a rest element is used in destructuring (#5833)

### Pull Requests

- [#5833](https://github.com/rollup/rollup/pull/5833): include all properties if a rest element is destructed (@TrickyPi)

## 4.34.3

_2025-02-05_

### Bug Fixes

- Ensure properties of "this" are included in getters (#5831)

### Pull Requests

- [#5831](https://github.com/rollup/rollup/pull/5831): include the properties that accessed by this (@TrickyPi)

## 4.34.2

_2025-02-04_

### Bug Fixes

- Fix an issue where not all usages of a function were properly detected (#5827)

### Pull Requests

- [#5827](https://github.com/rollup/rollup/pull/5827): Ensure that functions provided to a constructor are properly deoptimized (@lukastaegert)

## 4.34.1

_2025-02-03_

### Bug Fixes

- Ensure throwing objects includes the entire object (#5825)

### Pull Requests

- [#5825](https://github.com/rollup/rollup/pull/5825): Ensure that all properties of throw statements are included (@lukastaegert)

## 4.34.0

_2025-02-01_

### Features

- Tree-shake unused properties in object literals (re-implements #5420) (#5737)

### Pull Requests

- [#5737](https://github.com/rollup/rollup/pull/5737): Reapply object tree-shaking (@lukastaegert, @TrickyPi)

## 4.33.0

_2025-02-01_

### Features

- Correctly detect literal value of more negated expressions (#5812)

### Bug Fixes

- Use the correct with/assert attribute key in dynamic imports (#5818)
- Fix an issue where logical expressions were considered to have the wrong value (#5819)

### Pull Requests

- [#5812](https://github.com/rollup/rollup/pull/5812): feat: optimize the literal value of unary expressions (@TrickyPi)
- [#5816](https://github.com/rollup/rollup/pull/5816): fix(deps): update swc monorepo (major) (@renovate[bot], @lukastaegert)
- [#5817](https://github.com/rollup/rollup/pull/5817): fix(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#5818](https://github.com/rollup/rollup/pull/5818): support for changing the attributes key for dynamic imports (@TrickyPi)
- [#5819](https://github.com/rollup/rollup/pull/5819): Return UnknownValue if getLiteralValueAtPath is called recursively within logical expressions (@TrickyPi)
- [#5820](https://github.com/rollup/rollup/pull/5820): return null (@kingma-sbw)

## 4.32.1

_2025-01-28_

### Bug Fixes

- Fix possible crash when optimizing logical expressions (#5804)

### Pull Requests

- [#5804](https://github.com/rollup/rollup/pull/5804): fix: set hasDeoptimizedCache to true as early as possible (@TrickyPi)
- [#5813](https://github.com/rollup/rollup/pull/5813): Fix typo (@kantuni)

## 4.32.0

_2025-01-24_

### Features

- Add watch.onInvalidate option to trigger actions immediately when a file is changed (#5799)

### Bug Fixes

- Fix incorrect urls in CLI warnings (#5809)

### Pull Requests

- [#5799](https://github.com/rollup/rollup/pull/5799): Feature/watch on invalidate (@drebrez, @lukastaegert)
- [#5808](https://github.com/rollup/rollup/pull/5808): chore(deps): update dependency vite to v6.0.9 [security] (@renovate[bot])
- [#5809](https://github.com/rollup/rollup/pull/5809): fix: avoid duplicate rollupjs.org prefix (@GauBen, @lukastaegert)
- [#5810](https://github.com/rollup/rollup/pull/5810): chore(deps): update dependency @shikijs/vitepress-twoslash to v2 (@renovate[bot])
- [#5811](https://github.com/rollup/rollup/pull/5811): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])

## 4.31.0

_2025-01-19_

### Features

- Do not immediately quit when trying to use watch mode from within non-TTY environments (#5803)

### Bug Fixes

- Handle files with more than one UTF-8 BOM header (#5806)

### Pull Requests

- [#5792](https://github.com/rollup/rollup/pull/5792): fix(deps): update rust crate swc_compiler_base to v8 (@renovate[bot])
- [#5793](https://github.com/rollup/rollup/pull/5793): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5794](https://github.com/rollup/rollup/pull/5794): chore(deps): lock file maintenance (@renovate[bot])
- [#5801](https://github.com/rollup/rollup/pull/5801): chore(deps): update dependency eslint-config-prettier to v10 (@renovate[bot])
- [#5802](https://github.com/rollup/rollup/pull/5802): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5803](https://github.com/rollup/rollup/pull/5803): Support watch mode in yarn, gradle and containers (@lukastaegert)
- [#5806](https://github.com/rollup/rollup/pull/5806): fix: strip all BOMs (@TrickyPi)

## 4.30.1

_2025-01-07_

### Bug Fixes

- Prevent invalid code when simplifying unary expressions in switch cases (#5786)

### Pull Requests

- [#5786](https://github.com/rollup/rollup/pull/5786): fix: consider that literals cannot following switch case. (@TrickyPi)

## 4.30.0

_2025-01-06_

### Features

- Inline values of resolvable unary expressions for improved tree-shaking (#5775)

### Pull Requests

- [#5775](https://github.com/rollup/rollup/pull/5775): feat: enhance the treehshaking for unary expression (@TrickyPi)
- [#5783](https://github.com/rollup/rollup/pull/5783): Improve CI caching for node_modules (@lukastaegert)

## 4.29.2

_2025-01-05_

### Bug Fixes

- Keep import attributes when using dynamic ESM `import()` expressions from CommonJS (#5781)

### Pull Requests

- [#5772](https://github.com/rollup/rollup/pull/5772): Improve caching on CI (@lukastaegert)
- [#5773](https://github.com/rollup/rollup/pull/5773): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5780](https://github.com/rollup/rollup/pull/5780): feat: use picocolors instead of colorette (@re-taro)
- [#5781](https://github.com/rollup/rollup/pull/5781): fix: keep import attributes for cjs format (@TrickyPi)

## 4.29.1

_2024-12-21_

### Bug Fixes

- Fix crash from deoptimized logical expressions (#5771)

### Pull Requests

- [#5769](https://github.com/rollup/rollup/pull/5769): Remove unnecessary lifetimes (@lukastaegert)
- [#5771](https://github.com/rollup/rollup/pull/5771): fix: do not optimize the literal value if the cache is deoptimized (@TrickyPi)

## 4.29.0

_2024-12-20_

### Features

- Treat objects as truthy and always check second argument to better simplify logical expressions (#5763)

### Pull Requests

- [#5759](https://github.com/rollup/rollup/pull/5759): docs: add utf-8 encoding to JSON file reading (@chouchouji)
- [#5760](https://github.com/rollup/rollup/pull/5760): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5763](https://github.com/rollup/rollup/pull/5763): fix: introduce UnknownFalsyValue for enhancing if statement tree-shaking (@TrickyPi)
- [#5766](https://github.com/rollup/rollup/pull/5766): chore(deps): update dependency @rollup/plugin-node-resolve to v16 (@renovate[bot])
- [#5767](https://github.com/rollup/rollup/pull/5767): fix(deps): lock file maintenance minor/patch updates (@renovate[bot])

## 4.28.1

_2024-12-06_

### Bug Fixes

- Support running Rollup natively on LoongArch (#5749)
- Add optional `debugId` to `SourceMap` types (#5751)

### Pull Requests

- [#5749](https://github.com/rollup/rollup/pull/5749): feat: add support for LoongArch (@darkyzhou)
- [#5751](https://github.com/rollup/rollup/pull/5751): feat: Add `debugId` to `SourceMap` types (@timfish, @lukastaegert)
- [#5752](https://github.com/rollup/rollup/pull/5752): chore(deps): update dependency mocha to v11 (@renovate[bot])
- [#5753](https://github.com/rollup/rollup/pull/5753): chore(deps): update dependency vite to v6 (@renovate[bot])
- [#5754](https://github.com/rollup/rollup/pull/5754): fix(deps): update swc monorepo (major) (@renovate[bot])
- [#5755](https://github.com/rollup/rollup/pull/5755): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5756](https://github.com/rollup/rollup/pull/5756): Test if saving the Cargo cache can speed up FreeBSD (@lukastaegert)

## 4.28.0

_2024-11-30_

### Features

- Allow to specify how to handle import attributes when transpiling Rollup config files (#5743)

### Pull Requests

- [#5743](https://github.com/rollup/rollup/pull/5743): fix: supports modify the import attributes key in the config file (@TrickyPi, @lukastaegert)
- [#5747](https://github.com/rollup/rollup/pull/5747): chore(deps): update codecov/codecov-action action to v5 (@renovate[bot])
- [#5748](https://github.com/rollup/rollup/pull/5748): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])

## 4.27.4

_2024-11-23_

### Bug Fixes

- Update bundled magic-string to support sourcemap debug ids (#5740)

### Pull Requests

- [#5740](https://github.com/rollup/rollup/pull/5740): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])

## 4.27.3

_2024-11-18_

### Bug Fixes

- Revert object property tree-shaking for now (#5736)

### Pull Requests

- [#5736](https://github.com/rollup/rollup/pull/5736): Revert object tree-shaking until some issues have been resolved (@lukastaegert)

## 4.27.2

_2024-11-15_

### Bug Fixes

- Ensure unused variables in patterns are always deconflicted if rendered (#5728)

### Pull Requests

- [#5728](https://github.com/rollup/rollup/pull/5728): Fix more variable deconflicting issues (@lukastaegert)

## 4.27.1

_2024-11-15_

### Bug Fixes

- Fix some situations where parameter declarations could put Rollup into an infinite loop (#5727)

### Pull Requests

- [#5727](https://github.com/rollup/rollup/pull/5727): Debug out-of-memory issues with Rollup v4.27.0 (@lukastaegert)

## 4.27.0

_2024-11-15_

### Features

- Tree-shake unused properties in object literals (#5420)

### Bug Fixes

- Change hash length limit to 21 to avoid inconsistent hash length (#5423)

### Pull Requests

- [#5420](https://github.com/rollup/rollup/pull/5420): feat: implement object tree-shaking (@TrickyPi, @lukastaegert)
- [#5723](https://github.com/rollup/rollup/pull/5723): Reduce max hash size to 21 (@lukastaegert)
- [#5724](https://github.com/rollup/rollup/pull/5724): fix(deps): update swc monorepo (major) (@renovate[bot])
- [#5725](https://github.com/rollup/rollup/pull/5725): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])

## 4.26.0

_2024-11-13_

### Features

- Allow to avoid `await bundle.close()` via explicit resource management in TypeScript (#5721)

### Pull Requests

- [#5721](https://github.com/rollup/rollup/pull/5721): feat: support `using` for `RollupBuild` (@shulaoda)

## 4.25.0

_2024-11-09_

### Features

- Add `output.sourcemapDebugIds` option to add matching debug ids to sourcemaps and code for tools like Sentry or Rollbar (#5712)

### Bug Fixes

- Make it easier to manually reproduce base16 hashes by using a more standard base16 conversion algorithm (#5719)

### Pull Requests

- [#5712](https://github.com/rollup/rollup/pull/5712): feat: Add support for injecting Debug IDs (@timfish)
- [#5717](https://github.com/rollup/rollup/pull/5717): fix(deps): update swc monorepo (major) (@renovate[bot])
- [#5718](https://github.com/rollup/rollup/pull/5718): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5719](https://github.com/rollup/rollup/pull/5719): Use a less surprising base-16 encoding (@lukastaegert)

## 4.24.4

_2024-11-04_

### Bug Fixes

- Ensure mutations by handlers in Proxy definitions are always respected when tree-shaking (#5713)

### Pull Requests

- [#5708](https://github.com/rollup/rollup/pull/5708): Update configuration-options document (@sacru2red, @lukastaegert)
- [#5711](https://github.com/rollup/rollup/pull/5711): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5713](https://github.com/rollup/rollup/pull/5713): fix: Deoptimize the proxied object if its property is reassigned in the handler functions (@TrickyPi)

## 4.24.3

_2024-10-29_

### Bug Fixes

- Slightly reduce memory consumption by specifying fixed array sizes where possible (#5703)

### Pull Requests

- [#5703](https://github.com/rollup/rollup/pull/5703): perf: use pre-allocated arrays for known result sizes (@GalacticHypernova)

## 4.24.2

_2024-10-27_

### Bug Fixes

- Add missing build dependency (#5705)

### Pull Requests

- [#5705](https://github.com/rollup/rollup/pull/5705): Fix "Couldn't find package" error when installing rollup using yarn (@tagattie)

## 4.24.1

_2024-10-27_

### Bug Fixes

- Support running Rollup natively on FreeBSD (#5698)

### Pull Requests

- [#5689](https://github.com/rollup/rollup/pull/5689): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5690](https://github.com/rollup/rollup/pull/5690): chore(deps): update dependency @inquirer/prompts to v7 (@renovate[bot])
- [#5691](https://github.com/rollup/rollup/pull/5691): chore(deps): update dependency eslint-plugin-unicorn to v56 (@renovate[bot])
- [#5692](https://github.com/rollup/rollup/pull/5692): chore(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#5695](https://github.com/rollup/rollup/pull/5695): fix(deps): update swc monorepo (major) (@renovate[bot])
- [#5696](https://github.com/rollup/rollup/pull/5696): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5698](https://github.com/rollup/rollup/pull/5698): Add support for FreeBSD (x64 and arm64) (@tagattie, @lukastaegert)

## 4.24.0

_2024-10-02_

### Features

- Support preserving and transpiling JSX syntax (#5668)

### Pull Requests

- [#5668](https://github.com/rollup/rollup/pull/5668): Introduce JSX support (@lukastaegert, @Martin-Idel, @felixhuttmann, @AlexDroll, @tiptr)

## 4.23.0

_2024-10-01_

### Features

- Collect all emitted names and originalFileNames for assets (#5686)

### Pull Requests

- [#5686](https://github.com/rollup/rollup/pull/5686): Add names and originalFileNames to assets (@lukastaegert)

## 4.22.5

_2024-09-27_

### Bug Fixes

- Allow parsing of certain unicode characters again (#5674)

### Pull Requests

- [#5674](https://github.com/rollup/rollup/pull/5674): Fix panic with unicode characters (@sapphi-red, @lukastaegert)
- [#5675](https://github.com/rollup/rollup/pull/5675): chore(deps): update dependency rollup to v4.22.4 [security] (@renovate[bot])
- [#5680](https://github.com/rollup/rollup/pull/5680): chore(deps): update dependency @rollup/plugin-commonjs to v28 (@renovate[bot], @lukastaegert)
- [#5681](https://github.com/rollup/rollup/pull/5681): chore(deps): update dependency @rollup/plugin-replace to v6 (@renovate[bot])
- [#5682](https://github.com/rollup/rollup/pull/5682): chore(deps): update dependency @rollup/plugin-typescript to v12 (@renovate[bot])
- [#5684](https://github.com/rollup/rollup/pull/5684): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])

## 2.79.2

_2024-09-26_

### Bug Fixes

- Fix a vulnerability in generated code that affects IIFE, UMD and CJS bundles when run in a browser context (#5671)

### Pull Requests

- [#5671](https://github.com/rollup/rollup/pull/5671): Fix DOM Clobbering CVE (@lukastaegert)

## 3.29.5

_2024-09-21_

### Bug Fixes

- Fix a vulnerability in generated code that affects IIFE, UMD and CJS bundles when run in a browser context (#5671)

### Pull Requests

- [#5671](https://github.com/rollup/rollup/pull/5671): Fix DOM Clobbering CVE (@lukastaegert)

## 4.22.4

_2024-09-21_

### Bug Fixes

- Fix a vulnerability in generated code that affects IIFE, UMD and CJS bundles when run in a browser context (#5671)

### Pull Requests

- [#5670](https://github.com/rollup/rollup/pull/5670): refactor: Use object.prototype to check for reserved properties (@YuHyeonWook)
- [#5671](https://github.com/rollup/rollup/pull/5671): Fix DOM Clobbering CVE (@lukastaegert)

## 4.22.3

_2024-09-21_

### Bug Fixes

- Ensure that mutations in modules without side effects are observed while properly handling transitive dependencies (#5669)

### Pull Requests

- [#5669](https://github.com/rollup/rollup/pull/5669): Ensure impure dependencies of pure modules are added (@lukastaegert)

## 4.22.2

_2024-09-20_

### Bug Fixes

- Revert fix for side effect free modules until other issues are investigated (#5667)

### Pull Requests

- [#5667](https://github.com/rollup/rollup/pull/5667): Partially revert #5658 and re-apply #5644 (@lukastaegert)

## 4.22.1

_2024-09-20_

### Bug Fixes

- Revert #5644 "stable chunk hashes" while issues are being investigated

### Pull Requests

- [#5663](https://github.com/rollup/rollup/pull/5663): chore(deps): update dependency inquirer to v11 (@renovate[bot], @lukastaegert)
- [#5664](https://github.com/rollup/rollup/pull/5664): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5665](https://github.com/rollup/rollup/pull/5665): fix: type in CI file (@YuHyeonWook)
- [#5666](https://github.com/rollup/rollup/pull/5666): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])

## 4.22.0

_2024-09-19_

### Features

- Add additional known global values to avoid access side effects (#5651)

### Bug Fixes

- Ensure deterministic chunk hash generation despite async renderChunk hook (#5644)
- Improve side effect detection when using "smallest" treeshaking preset when imports are optimized away (#5658)

### Pull Requests

- [#5644](https://github.com/rollup/rollup/pull/5644): fix: apply final hashes deterministically with stable placeholders set (@mattkubej, @lukastaegert)
- [#5646](https://github.com/rollup/rollup/pull/5646): chore(deps): update dependency @mermaid-js/mermaid-cli to v11 (@renovate[bot])
- [#5647](https://github.com/rollup/rollup/pull/5647): chore(deps): update dependency concurrently to v9 (@renovate[bot])
- [#5648](https://github.com/rollup/rollup/pull/5648): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5651](https://github.com/rollup/rollup/pull/5651): feat: add `AggregateError`, `FinalizationRegistry`, `WeakRef` to knownGlobals (@re-taro)
- [#5653](https://github.com/rollup/rollup/pull/5653): Fix example selection in REPL (@lukastaegert)
- [#5657](https://github.com/rollup/rollup/pull/5657): chore(deps): update dependency vite to v5.4.6 [security] (@renovate[bot])
- [#5658](https://github.com/rollup/rollup/pull/5658): Detect variable reassignments in modules without side effects (@lukastaegert)

## 4.21.3

_2024-09-12_

### Bug Fixes

- Always respect side effects in left-hand side of optional chain (#5642)
- Update stack trace for augmented errors to not hide relevant information (#5640)

### Pull Requests

- [#5636](https://github.com/rollup/rollup/pull/5636): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5637](https://github.com/rollup/rollup/pull/5637): chore(deps): lock file maintenance (@renovate[bot])
- [#5640](https://github.com/rollup/rollup/pull/5640): fix: keep the message of stack up-to-date (@TrickyPi)
- [#5642](https://github.com/rollup/rollup/pull/5642): fix: include left-side effect of optional chaining in the end of hasEffectsAsChainElement (@TrickyPi)

## 4.21.2

_2024-08-30_

### Bug Fixes

- Handle IIFE/UMD namespace definitions conflicting with a builtin property (#5605)

### Pull Requests

- [#5605](https://github.com/rollup/rollup/pull/5605): fix: Wrong namespace property definition (@thirumurugan-git, @lukastaegert)
- [#5630](https://github.com/rollup/rollup/pull/5630): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5631](https://github.com/rollup/rollup/pull/5631): chore(deps): lock file maintenance (@renovate[bot])
- [#5632](https://github.com/rollup/rollup/pull/5632): chore(deps): lock file maintenance (@renovate[bot])

## 4.21.1

_2024-08-26_

### Bug Fixes

- Ensure `closeWatcher` hook is called when watch mode is aborted via Ctrl+C (#5618)
- Do not produce invalid code for `import.meta.url` in compact mode (#5624)
- Do not throw when generating chunk names when preserving modules in Windows (#5625)

### Pull Requests

- [#5591](https://github.com/rollup/rollup/pull/5591): chore(deps): update dependency @types/eslint to v9 (@renovate[bot], @lukastaegert)
- [#5618](https://github.com/rollup/rollup/pull/5618): preload the WASM file even though the version is undefined. (@TrickyPi)
- [#5619](https://github.com/rollup/rollup/pull/5619): Call and await closeWatcher hooks on exit signals (@lukastaegert)
- [#5622](https://github.com/rollup/rollup/pull/5622): chore(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#5624](https://github.com/rollup/rollup/pull/5624): fix: add space for DOCUMENT_CURRENT_SCRIPT template (@TrickyPi)
- [#5625](https://github.com/rollup/rollup/pull/5625): fix: get the right chunk name for preserve modules in Windows (@TrickyPi, @lukastaegert)

## 4.21.0

_2024-08-18_

### Features

- Add option to configure directory for virtual modules when preserving modules (#5602)

### Pull Requests

- [#5602](https://github.com/rollup/rollup/pull/5602): feat: introduce the virtualDirname option to customize the virtual directory name (@TrickyPi)
- [#5607](https://github.com/rollup/rollup/pull/5607): chore(deps): update typescript-eslint monorepo to v8 (major) (@renovate[bot], @lukastaegert)
- [#5608](https://github.com/rollup/rollup/pull/5608): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5611](https://github.com/rollup/rollup/pull/5611): chore: fix the `noConflict` option in REPL. (@7086cmd)
- [#5613](https://github.com/rollup/rollup/pull/5613): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5614](https://github.com/rollup/rollup/pull/5614): chore(deps): lock file maintenance (@renovate[bot])

## 4.20.0

_2024-08-03_

### Features

- Allow plugins to specify the original file name when emitting assets (#5596)

### Pull Requests

- [#5596](https://github.com/rollup/rollup/pull/5596): Add originalFIleName property to emitted assets (@lukastaegert)
- [#5599](https://github.com/rollup/rollup/pull/5599): chore(deps): update dependency eslint-plugin-unicorn to v55 (@renovate[bot], @lukastaegert)
- [#5600](https://github.com/rollup/rollup/pull/5600): chore(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)

## 4.19.2

_2024-08-01_

### Bug Fixes

- Avoid "cannot get value of null" error when using optional chaining with namespaces (#5597)

### Pull Requests

- [#5597](https://github.com/rollup/rollup/pull/5597): Fix retrieval of literal values for chained namespaces (@lukastaegert)

## 4.19.1

_2024-07-27_

### Bug Fixes

- Do not remove parantheses when tree-shaking logical expressions (#5584)
- Do not ignore side effects in calls left of an optional chaining operator (#5589)

### Pull Requests

- [#5584](https://github.com/rollup/rollup/pull/5584): fix: find whitespace from operator position to start (@TrickyPi)
- [#5587](https://github.com/rollup/rollup/pull/5587): docs: improve command by code-group (@thinkasany, @lukastaegert)
- [#5589](https://github.com/rollup/rollup/pull/5589): Fix side effect detection in optional chains (@lukastaegert)
- [#5592](https://github.com/rollup/rollup/pull/5592): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5593](https://github.com/rollup/rollup/pull/5593): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5594](https://github.com/rollup/rollup/pull/5594): chore(deps): lock file maintenance (@renovate[bot])
- [#5595](https://github.com/rollup/rollup/pull/5595): chore(deps): lock file maintenance (@renovate[bot])

## 4.19.0

_2024-07-20_

### Features

- Implement support for decorators (#5562)

### Bug Fixes

- Improve soucemap generation when tree-shaking logical expressions (#5581)

### Pull Requests

- [#5562](https://github.com/rollup/rollup/pull/5562): feat: implementing decorator support (@TrickyPi, @lukastaegert)
- [#5570](https://github.com/rollup/rollup/pull/5570): refactor(finalisers): condition branch (@Simon-He95, @zhangmo8)
- [#5572](https://github.com/rollup/rollup/pull/5572): Improve chunk and asset type information in docs (@lukastaegert)
- [#5573](https://github.com/rollup/rollup/pull/5573): Switch to audit resolver to ignore requirejs vulnerability (@lukastaegert)
- [#5575](https://github.com/rollup/rollup/pull/5575): chore(deps): update dependency inquirer to v10 (@renovate[bot], @lukastaegert)
- [#5576](https://github.com/rollup/rollup/pull/5576): chore(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#5580](https://github.com/rollup/rollup/pull/5580): chore(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#5581](https://github.com/rollup/rollup/pull/5581): When tree-shaking logical expression, make sure to remove all trailing white-space. (@lukastaegert)

## 4.18.1

_2024-07-08_

### Bug Fixes

- Prevent "%" in generated file names to ensure imports resolve (#5535)

### Pull Requests

- [#5524](https://github.com/rollup/rollup/pull/5524): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5525](https://github.com/rollup/rollup/pull/5525): chore(deps): lock file maintenance (@renovate[bot])
- [#5526](https://github.com/rollup/rollup/pull/5526): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5527](https://github.com/rollup/rollup/pull/5527): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5529](https://github.com/rollup/rollup/pull/5529): Use Spanned trait to simplify logic (@lukastaegert)
- [#5530](https://github.com/rollup/rollup/pull/5530): Fix typos in ARCHITECTURE.md (@younggglcy)
- [#5532](https://github.com/rollup/rollup/pull/5532): Use Rust macros for converters where possible (@lukastaegert)
- [#5535](https://github.com/rollup/rollup/pull/5535): fix: escape `%` if URI malformed (@baseballyama, @lukastaegert)
- [#5536](https://github.com/rollup/rollup/pull/5536): chore(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#5541](https://github.com/rollup/rollup/pull/5541): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5542](https://github.com/rollup/rollup/pull/5542): chore(deps): lock file maintenance (@renovate[bot])
- [#5543](https://github.com/rollup/rollup/pull/5543): Watch rust files and rebuild during dev (@lukastaegert)
- [#5544](https://github.com/rollup/rollup/pull/5544): Refactor AST converters (@lukastaegert)
- [#5545](https://github.com/rollup/rollup/pull/5545): chore(deps): update dependency @rollup/plugin-commonjs to v26 (@renovate[bot])
- [#5546](https://github.com/rollup/rollup/pull/5546): chore(deps): update dependency nyc to v17 (@renovate[bot])
- [#5547](https://github.com/rollup/rollup/pull/5547): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5548](https://github.com/rollup/rollup/pull/5548): chore(deps): lock file maintenance (@renovate[bot])
- [#5549](https://github.com/rollup/rollup/pull/5549): chore(deps): lock file maintenance (@renovate[bot])
- [#5550](https://github.com/rollup/rollup/pull/5550): chore(deps): update dependency eslint-plugin-unicorn to v54 (@renovate[bot], @lukastaegert)
- [#5551](https://github.com/rollup/rollup/pull/5551): chore(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#5555](https://github.com/rollup/rollup/pull/5555): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5556](https://github.com/rollup/rollup/pull/5556): chore(deps): lock file maintenance (@renovate[bot])
- [#5558](https://github.com/rollup/rollup/pull/5558): Consider that the body of ClassBody might be of type StaticBlock (@TrickyPi)
- [#5565](https://github.com/rollup/rollup/pull/5565): refactor(ast): conditional branch (@Simon-He95)
- [#5566](https://github.com/rollup/rollup/pull/5566): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5567](https://github.com/rollup/rollup/pull/5567): chore(deps): lock file maintenance (@renovate[bot])

## 4.18.0

_2024-05-22_

### Features

- Resolve import.meta.filename and .dirname in transpiled plugins (#5520)

### Pull Requests

- [#5504](https://github.com/rollup/rollup/pull/5504): Auto generate node index (@lukastaegert)
- [#5507](https://github.com/rollup/rollup/pull/5507): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5508](https://github.com/rollup/rollup/pull/5508): chore(deps): lock file maintenance (@renovate[bot])
- [#5510](https://github.com/rollup/rollup/pull/5510): Split up converter.rs into AST nodes (@lukastaegert)
- [#5512](https://github.com/rollup/rollup/pull/5512): chore(deps): update dependency builtin-modules to v4 (@renovate[bot], @lukastaegert)
- [#5514](https://github.com/rollup/rollup/pull/5514): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5518](https://github.com/rollup/rollup/pull/5518): chore(deps): update dependency eslint-plugin-unicorn to v53 (@renovate[bot], @lukastaegert)
- [#5519](https://github.com/rollup/rollup/pull/5519): chore(deps): lock file maintenance minor/patch updates (@renovate[bot], @lukastaegert)
- [#5520](https://github.com/rollup/rollup/pull/5520): Resolve import.meta.{filename,dirname} in files imported from config (@BPScott)
- [#5521](https://github.com/rollup/rollup/pull/5521): docs: correct base32 to base36 in documentation (@highcastlee)

## 4.17.2

_2024-04-30_

### Bug Fixes

- Fix tree-shaking problems when using spread arguments (#5503)

### Pull Requests

- [#5501](https://github.com/rollup/rollup/pull/5501): Slightly improve perf report (@lukastaegert)
- [#5503](https://github.com/rollup/rollup/pull/5503): fix: rest element should deoptimize parameter values (@liuly0322)

## 4.17.1

_2024-04-29_

### Bug Fixes

- Prevent infinite recursions for certain constructor invocations (#5500)

### Pull Requests

- [#5500](https://github.com/rollup/rollup/pull/5500): fix: parameter variable infinite recursion error (@liuly0322)

## 4.17.0

_2024-04-27_

### Features

- Track function call arguments to optimize functions only called once or with the same literal values (re-release from 4.16.0) (#5483)

### Bug Fixes

- Reduce browser WASM size to a fraction by changing optimization settings (#5494)

### Pull Requests

- [#5483](https://github.com/rollup/rollup/pull/5483): feature(fix): function parameter tracking (@liuly0322)
- [#5488](https://github.com/rollup/rollup/pull/5488): Report performance in CI (@TrickyPi)
- [#5489](https://github.com/rollup/rollup/pull/5489): Create FUNDING.json (@BenJam)
- [#5492](https://github.com/rollup/rollup/pull/5492): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5493](https://github.com/rollup/rollup/pull/5493): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5494](https://github.com/rollup/rollup/pull/5494): Use opt-level=z for browser wasm (@sapphi-red)

## 4.16.4

_2024-04-23_

### Bug Fixes

- Revert function parameter tracking logic introduced in 4.16.0 to work on some remaining issues (#5487)

### Pull Requests

- [#5487](https://github.com/rollup/rollup/pull/5487): Revert function parameter tracking logic for now (@lukastaegert)

## 4.16.3

_2024-04-23_

### Bug Fixes

- Do not optimize IIFEs that have a name and are again referenced inside their definition (#5486)

### Pull Requests

- [#5486](https://github.com/rollup/rollup/pull/5486): fix: only optimize annoymous iife (@liuly0322)

## 4.16.2

_2024-04-22_

### Bug Fixes

- Resolve a situation condition where reassignments of function parameters were not tracked properly (#5482)
- Make sure that for armv7 packages, only one package is downloaded for the user (musl or gnu) (#5479)

### Pull Requests

- [#5479](https://github.com/rollup/rollup/pull/5479): Add libc field to armv7 packages (@sapphi-red)
- [#5482](https://github.com/rollup/rollup/pull/5482): fix: function parameter reassigned update (@liuly0322)

## 4.16.1

_2024-04-21_

### Bug Fixes

- Fix crash when rendering logical or conditional expressions (#5481)

### Pull Requests

- [#5481](https://github.com/rollup/rollup/pull/5481): fix: conditional/logical expression should request a new tree-shaking (@liuly0322)

## 4.16.0

_2024-04-21_

### Features

- Track function call arguments to optimize functions only called once or with the same literal values (#5443)

### Pull Requests

- [#5443](https://github.com/rollup/rollup/pull/5443): feat: improve tree-shaking by propagate const parameter (@liuly0322, @lukastaegert)

## 4.15.0

_2024-04-20_

### Features

- Add output.importAttributesKey option to select whether to use "with" or "assert" for import attributes (#5474)

### Pull Requests

- [#5474](https://github.com/rollup/rollup/pull/5474): Add ImportAttributesKey to choose keyword ("with" | "assert") (@doubleaa93, @lukastaegert)
- [#5475](https://github.com/rollup/rollup/pull/5475): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5477](https://github.com/rollup/rollup/pull/5477): Try to run emulated smoke tests for Linux environments (@lukastaegert)

## 4.14.3

_2024-04-15_

### Bug Fixes

- Support Alpine Linux and other MUSL builds on ARM (#5471)

### Pull Requests

- [#5471](https://github.com/rollup/rollup/pull/5471): Add linux arm musl build (@sapphi-red)

## 4.14.2

_2024-04-12_

### Bug Fixes

- Do not create invalid code when reexporting both a namespace and the default export from that namespace (#5466)
- Ensure ppc64 platform is properly detected (#5460)

### Pull Requests

- [#5456](https://github.com/rollup/rollup/pull/5456): Add high-level architecture documentation (@lukastaegert)
- [#5460](https://github.com/rollup/rollup/pull/5460): Fix ppc64le target (@lukastaegert)
- [#5463](https://github.com/rollup/rollup/pull/5463): chore: tweak the comment about files should not be edited (@TrickyPi)
- [#5466](https://github.com/rollup/rollup/pull/5466): Ensure reexported namespaces do not prevent creation of default export helpers (@lukastaegert)
- [#5468](https://github.com/rollup/rollup/pull/5468): chore(deps): update dependency eslint-plugin-unicorn to v52 (@renovate[bot], @lukastaegert)
- [#5469](https://github.com/rollup/rollup/pull/5469): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5470](https://github.com/rollup/rollup/pull/5470): chore(deps): lock file maintenance (@renovate[bot])

## 4.14.1

_2024-04-07_

### Bug Fixes

- Show better error when running on musl Linux where the musl build is not supported (#5454)

### Pull Requests

- [#5451](https://github.com/rollup/rollup/pull/5451): chore: generate string constants from config (@TrickyPi)
- [#5452](https://github.com/rollup/rollup/pull/5452): chore(deps): lock file maintenance minor/patch updates (@renovate[bot])
- [#5453](https://github.com/rollup/rollup/pull/5453): chore(deps): lock file maintenance (@renovate[bot])
- [#5454](https://github.com/rollup/rollup/pull/5454): Improve error message when running on unsupported MUSL Linux (@lukastaegert)
- [#5455](https://github.com/rollup/rollup/pull/5455): Remove inlining logic in AST (de-)serializer (@lukastaegert)

## 4.14.0

_2024-04-03_

### Features

- Display error causes in Rollup CLI (#5422)
- Add basic support for explicit resource management via "using" and "await using" (#5423)

### Pull Requests

- [#5422](https://github.com/rollup/rollup/pull/5422): feat: show all cause in Error (@devohda, @lukastaegert)
- [#5444](https://github.com/rollup/rollup/pull/5444): feat: support explicit-resource-management (@TrickyPi)
- [#5445](https://github.com/rollup/rollup/pull/5445): docs: add `@shikiji/vitepress-twoslash` (@sapphi-red)
- [#5447](https://github.com/rollup/rollup/pull/5447): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])
- [#5448](https://github.com/rollup/rollup/pull/5448): chore(deps): lock file maintenance (@renovate[bot])

## 4.13.2

_2024-03-28_

### Bug Fixes

- Ensure accessing module info is cached after the build phase for improved performance (#5438)
- Support powerpc64le CPUs (#5350)

### Pull Requests

- [#5350](https://github.com/rollup/rollup/pull/5350): Add support for ppc64le (@pavolloffay, @lukastaegert)
- [#5438](https://github.com/rollup/rollup/pull/5438): Cache module info getters before output generation (@bluwy, @lukastaegert)

## 4.13.1

_2024-03-27_

### Bug Fixes

- Add new linux-s390x-gnu native binary package (#5346)

### Pull Requests

- [#5346](https://github.com/rollup/rollup/pull/5346): Add support for linux s390x gnu (@edlerd)
- [#5430](https://github.com/rollup/rollup/pull/5430): chore(deps): update dependency @vue/eslint-config-typescript to v13 (@renovate[bot], @lukastaegert)
- [#5431](https://github.com/rollup/rollup/pull/5431): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])
- [#5432](https://github.com/rollup/rollup/pull/5432): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])
- [#5436](https://github.com/rollup/rollup/pull/5436): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])
- [#5437](https://github.com/rollup/rollup/pull/5437): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])

## 4.13.0

_2024-03-12_

### Features

- Ensure that the location of parse errors and other logs is encoded in the error message as well (#5424)

### Pull Requests

- [#5417](https://github.com/rollup/rollup/pull/5417): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])
- [#5418](https://github.com/rollup/rollup/pull/5418): chore(deps): lock file maintenance (@renovate[bot])
- [#5419](https://github.com/rollup/rollup/pull/5419): chore: fix typo (@OnlyWick)
- [#5424](https://github.com/rollup/rollup/pull/5424): Add locations to logs, warnings and error messages ( @lukastaegert)

## 4.12.1

_2024-03-06_

### Bug Fixes

- Escape special characters in file references (#5404)

### Pull Requests

- [#5398](https://github.com/rollup/rollup/pull/5398): Rename `getRollupEror` to `getRollupError` (@MrRefactoring)
- [#5399](https://github.com/rollup/rollup/pull/5399): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])
- [#5404](https://github.com/rollup/rollup/pull/5404): fix: escape ids in `import.meta.ROLLUP_FILE_URL_referenceId` correctly (@sapphi-red)
- [#5406](https://github.com/rollup/rollup/pull/5406): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])
- [#5407](https://github.com/rollup/rollup/pull/5407): chore(deps): lock file maintenance (@renovate[bot])
- [#5411](https://github.com/rollup/rollup/pull/5411): Chunk assignment - Fix comment line breaks and typo (@yoavweiss, @lukastaegert)

## 4.12.0

_2024-02-16_

### Features

- Improve raw bundling performance by 10-15% when not using the cache or plugins that return an AST (#5391)

### Pull Requests

- [#5391](https://github.com/rollup/rollup/pull/5391): Improve performance by directly constructing AST from buffer ( @lukastaegert)
- [#5393](https://github.com/rollup/rollup/pull/5393): chore(deps): update dependency eslint-plugin-unicorn to v51 ( @renovate[bot])
- [#5394](https://github.com/rollup/rollup/pull/5394): chore(deps): update typescript-eslint monorepo to v7 (major) ( @renovate[bot])
- [#5395](https://github.com/rollup/rollup/pull/5395): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])

## 4.11.0

_2024-02-15_

### Features

- Add `output.reexportProtoFromExternal` option to disable special code for handling `__proto__` reexports (#5380)

### Bug Fixes

- Ensure namespace reexport code can be parsed by cjs-module-lexer (#5380)
- Throw when trying to reassing `const` variables (#5388)

### Pull Requests

- [#5380](https://github.com/rollup/rollup/pull/5380): fix: separately export `__proto__` for compatibility with CJS Transpiler Re-exports (@TrickyPi)
- [#5388](https://github.com/rollup/rollup/pull/5388): Add const reassign rule (@TrickyPi)

## 4.10.0

_2024-02-10_

### Features

- Support base-36 and base-16 hashes again via new `output.hashCharacters` option (#5371)

### Bug Fixes

- Do not crash process for panics in native code but throw them as JavaScript errors (#5383)

### Pull Requests

- [#5359](https://github.com/rollup/rollup/pull/5359): chore(deps): update actions/cache action to v4 (@renovate[bot])
- [#5360](https://github.com/rollup/rollup/pull/5360): chore(deps): update dependency pretty-ms to v9 (@renovate[bot])
- [#5366](https://github.com/rollup/rollup/pull/5366): chore(deps): update dependency husky to v9 (@renovate[bot])
- [#5367](https://github.com/rollup/rollup/pull/5367): chore(deps): update peter-evans/create-or-update-comment action to v4 (@renovate[bot])
- [#5368](https://github.com/rollup/rollup/pull/5368): chore(deps): update peter-evans/find-comment action to v3 ( @renovate[bot])
- [#5369](https://github.com/rollup/rollup/pull/5369): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])
- [#5370](https://github.com/rollup/rollup/pull/5370): Fix dependency range for Node types (@lukastaegert)
- [#5371](https://github.com/rollup/rollup/pull/5371): Implement "output.hashCharacters" option to define character set for file hashes (@lukastaegert)
- [#5372](https://github.com/rollup/rollup/pull/5372): Roll back vitepress as 1.0.0-rc.40 breaks the development build ( @lukastaegert)
- [#5382](https://github.com/rollup/rollup/pull/5382): Update documentation (@TrickyPi)
- [#5383](https://github.com/rollup/rollup/pull/5383): Catch Rust panics and then throw them in JS (@TrickyPi)
- [#5384](https://github.com/rollup/rollup/pull/5384): chore(deps): update codecov/codecov-action action to v4 ( @renovate[bot])
- [#5385](https://github.com/rollup/rollup/pull/5385): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])
- [#5386](https://github.com/rollup/rollup/pull/5386): Resolve all rollup imports to node_modules to avoid type conflict (@TrickyPi)

## 4.9.6

_2024-01-21_

### Bug Fixes

- Detect side effects when an element that was pushed into an array is modified via the array (#5352)

### Pull Requests

- [#5337](https://github.com/rollup/rollup/pull/5337): Generate AST transformers from config (@lukastaegert)
- [#5340](https://github.com/rollup/rollup/pull/5340): Also type-check d.ts files (@lukastaegert)
- [#5348](https://github.com/rollup/rollup/pull/5348): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])
- [#5351](https://github.com/rollup/rollup/pull/5351): chore(deps): update dependency vite to v5.0.12 [security] ( @renovate[bot])
- [#5352](https://github.com/rollup/rollup/pull/5352): Track mutations of elements pushed into arrays (@lukastaegert)

## 4.9.5

_2024-01-12_

### Bug Fixes

- Fix issue where on Windows, Rollup would not load due to problems with the MSVC executable (#5335)

### Pull Requests

- [#5334](https://github.com/rollup/rollup/pull/5334): Fix typo in commondir.ts (@akiomik)
- [#5335](https://github.com/rollup/rollup/pull/5335): build: static link msvc runtime on Windows x64 platform ( @Brooooooklyn)
- [#5338](https://github.com/rollup/rollup/pull/5338): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])

## 4.9.4

_2024-01-06_

### Bug Fixes

- Use quotes for keys in namespaces that are only numbers but are not valid integers (#5328)
- Allow to have comments between pure annotations and the annoted node (#5332)

### Pull Requests

- [#5328](https://github.com/rollup/rollup/pull/5328): Correctly handling number key (@LongTengDao)
- [#5332](https://github.com/rollup/rollup/pull/5332): Handle pure annotations that are separated by a comment ( @lukastaegert)

## 4.9.3

_2024-01-05_

### Bug Fixes

- Support `__proto__` as export/import name (#5313)
- Use ESTree AST type over custom type in user-facing types (#5323)

### Pull Requests

- [#5313](https://github.com/rollup/rollup/pull/5313): Correctly handling **proto** export as module object key ( @LongTengDao)
- [#5323](https://github.com/rollup/rollup/pull/5323): fix: Add estree.Program type to rollup.d.ts (@TrickyPi)
- [#5326](https://github.com/rollup/rollup/pull/5326): docs: fix grammar (@gigabites19)
- [#5329](https://github.com/rollup/rollup/pull/5329): chore(deps): update dependency @vue/eslint-config-prettier to v9 (@renovate[bot])
- [#5330](https://github.com/rollup/rollup/pull/5330): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])

## 4.9.2

_2023-12-30_

### Bug Fixes

- Extend support for arbitrary namespace identifiers in SystemJS (#5321)
- Do not wrongly flag functions without side effects as side effects if moduleSideEffects is false (#5322)

### Pull Requests

- [#5305](https://github.com/rollup/rollup/pull/5305): Add JSDoc types to internal scripts (@lukastaegert)
- [#5309](https://github.com/rollup/rollup/pull/5309): chore(deps): update actions/download-artifact action to v4 ( @renovate[bot])
- [#5311](https://github.com/rollup/rollup/pull/5311): chode: add node badge (@btea)
- [#5312](https://github.com/rollup/rollup/pull/5312): Remove rollup-plugin-thatworks from devDeps (@TrickyPi)
- [#5318](https://github.com/rollup/rollup/pull/5318): chore(deps): update dependency eslint-plugin-unicorn to v50 ( @renovate[bot])
- [#5319](https://github.com/rollup/rollup/pull/5319): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])
- [#5321](https://github.com/rollup/rollup/pull/5321): Handle arbitrary namespace identifiers in some SystemJS scenarios (@lukastaegert)
- [#5322](https://github.com/rollup/rollup/pull/5322): Do not handle declarations in modules without side effects as TDZ (@lukastaegert)

## 4.9.1

_2023-12-17_

### Bug Fixes

- Fix an issue where break statements could include the wrong label (#5297)

### Pull Requests

- [#5297](https://github.com/rollup/rollup/pull/5297): fix: use a new includedLabels in the body of the LabeledStatement (@TrickyPi)
- [#5300](https://github.com/rollup/rollup/pull/5300): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])

## 4.9.0

_2023-12-13_

### Features

- Fully support arbitrary strings as import and export identifiers (#5298)

### Pull Requests

- [#5296](https://github.com/rollup/rollup/pull/5296): Do not assume setTimeout return type (@kapouer)
- [#5298](https://github.com/rollup/rollup/pull/5298): Fully support arbitrary module namespace identifiers for all formats (@lukastaegert)

## 4.8.0

_2023-12-11_

### Features

- Improve `experimentalMinChunkSize` to take already loaded modules from dynamic imports into account (#5294)

### Pull Requests

- [#5294](https://github.com/rollup/rollup/pull/5294): Find more merge targets for experimentalMinChunkSize ( @lukastaegert)

## 4.7.0

_2023-12-08_

### Features

- Add build for Linux riscv64 architecture (#5288)

### Bug Fixes

- Improve error message when native Windows build does not start (#5284)

### Pull Requests

- [#5278](https://github.com/rollup/rollup/pull/5278): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])
- [#5281](https://github.com/rollup/rollup/pull/5281): Add logs and experimentalLogSideEffects to REPL (@lukastaegert)
- [#5284](https://github.com/rollup/rollup/pull/5284): Add friendly error for missing MSVC redistributable (@sapphi-red)
- [#5285](https://github.com/rollup/rollup/pull/5285): chore(deps): update dependency vite to v5.0.5 [security] ( @renovate[bot])
- [#5288](https://github.com/rollup/rollup/pull/5288): Add support for linux riscv64 gnu (@kxxt)
- [#5290](https://github.com/rollup/rollup/pull/5290): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])

## 4.6.1

_2023-11-30_

### Bug Fixes

- Resolve a situation where declaring the same `var` several times was considered a conflict (#5276)

### Pull Requests

- [#5275](https://github.com/rollup/rollup/pull/5275): Add TNG as special sponsor (@lukastaegert)
- [#5276](https://github.com/rollup/rollup/pull/5276): Allow to redeclare parameters multiple times in nested scopes ( @lukastaegert)

## 4.6.0

_2023-11-26_

### Features

- Allow `this.addWatchFile` in all plugin hooks (#5270)

### Bug Fixes

- Show helpful error when native binaries are not installed due to an `npm` issue (#5267)
- Do not access `this` context in `this.addWatchFile` so it does not need to be bound when passed around (#5270)

### Pull Requests

- [#5267](https://github.com/rollup/rollup/pull/5267): Add friendly error for npm bug (@sapphi-red)
- [#5270](https://github.com/rollup/rollup/pull/5270): Allow this.addWatchFile in all hooks (@lukastaegert)
- [#5272](https://github.com/rollup/rollup/pull/5272): Debug deployed graphs (@lukastaegert)

## 4.5.2

_2023-11-24_

### Bug Fixes

- Handle files with UTF-8 BOM when using the commonjs plugin (#5268)

### Pull Requests

- [#5268](https://github.com/rollup/rollup/pull/5268): fix: strip BOM before calling transform hook (@TrickyPi)
- [#5269](https://github.com/rollup/rollup/pull/5269): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])

## 4.5.1

_2023-11-21_

### Bug Fixes

- Do not error when a function expression uses the same name for a parameter and its id (#5262)

### Pull Requests

- [#5257](https://github.com/rollup/rollup/pull/5257): Fix graphs in docs, improve REPL colors (@lukastaegert)
- [#5262](https://github.com/rollup/rollup/pull/5262): Allow function expression parameters to shadow the function id ( @lukastaegert)

## 4.5.0

_2023-11-18_

### Bug Fixes

- Show a proper error when using native Rollup on armv7 musl Linux (#5255)

### Pull Requests

- [#5251](https://github.com/rollup/rollup/pull/5251): doc fix import assertions to attributes in API plugin development page (@lhapaipai)
- [#5253](https://github.com/rollup/rollup/pull/5253): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])
- [#5255](https://github.com/rollup/rollup/pull/5255): Error for armv7 musl build (@lukastaegert)

## 4.4.1

_2023-11-14_

### Bug Fixes

- Do not flag duplicate function declarations in function scopes as syntax errors (#5248)

### Pull Requests

- [#5248](https://github.com/rollup/rollup/pull/5248): Allow functions to redeclare vars and functions in function scopes (@lukastaegert)

## 4.4.0

_2023-11-12_

### Features

- Replace SWC linting with faster internal linting to error on duplicate declarations etc. (#5207)

### Bug Fixes

- Show proper error when an entry exports non-existing bindings (#5207)

### Pull Requests

- [#5207](https://github.com/rollup/rollup/pull/5207): perf: run lint while constructing nodes (@sapphi-red)

## 4.3.1

_2023-11-11_

### Bug Fixes

- Fix rename error when handling errors in watch mode (#5240)
- Prevent warning when using `--forceExit` (#5245)

### Pull Requests

- [#5240](https://github.com/rollup/rollup/pull/5240): fix: allow the name of Rollup Error to be modified (@TrickyPi)
- [#5243](https://github.com/rollup/rollup/pull/5243): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])
- [#5245](https://github.com/rollup/rollup/pull/5245): Ensure --forceExit works without warning (@lukastaegert)

## 4.3.0

_2023-11-03_

### Features

- Add `forceExit` CLI flag for situations where the CLI does not exit gracefully (#5195)

### Bug Fixes

- Properly catch errors when removing a temporary config file fails (#5198)

### Pull Requests

- [#5195](https://github.com/rollup/rollup/pull/5195): Add `forceExit` CLI flag (@raphael-theriault-swi)
- [#5198](https://github.com/rollup/rollup/pull/5198): fix: prevent `ENOENT` error on temp config removal (@jzempel)
- [#5237](https://github.com/rollup/rollup/pull/5237): chore: remove unused files and deps (@TrickyPi)
- [#5238](https://github.com/rollup/rollup/pull/5238): chore(deps): update dependency eslint-plugin-unicorn to v49 ( @renovate[bot])
- [#5239](https://github.com/rollup/rollup/pull/5239): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])

## 4.2.0

_2023-10-31_

### Features

- Run parsing in multiple threads and introduce `parseAstAsync` helper function (#5202)

### Pull Requests

- [#5202](https://github.com/rollup/rollup/pull/5202): perf: introduce `parseAstAsync` and parallelize parsing AST ( @sapphi-red)

## 4.1.6

_2023-10-31_

### Bug Fixes

- Fix a bug where emtpy block comments in certain positions could freeze Rollup (#5231)

### Pull Requests

- [#5228](https://github.com/rollup/rollup/pull/5228): build: ensure rust toolchain components for linting are installed (@jerome-benoit)
- [#5231](https://github.com/rollup/rollup/pull/5231): Render emtpy block comments after tree-shaken statements ( @lukastaegert)
- [#5232](https://github.com/rollup/rollup/pull/5232): Revert specifying rustfmt and clippy in toolchain file as it breaks REPL build (@lukastaegert)

## 4.1.5

_2023-10-28_

### Bug Fixes

- Fix an issue where actual entries that were also implicit entries could remain implicit (#5220)

### Pull Requests

- [#5209](https://github.com/rollup/rollup/pull/5209): Document Vite workaround for browser build (@curran)
- [#5215](https://github.com/rollup/rollup/pull/5215): chore(deps): update dependency lint-staged to v15 ( @renovate[bot])
- [#5216](https://github.com/rollup/rollup/pull/5216): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])
- [#5218](https://github.com/rollup/rollup/pull/5218): Update license plugin (@lukastaegert)
- [#5219](https://github.com/rollup/rollup/pull/5219): Fix error highlight in REPL (@lukastaegert)
- [#5220](https://github.com/rollup/rollup/pull/5220): Fix race condition when emitting implicitly dependent entries ( @lukastaegert)
- [#5224](https://github.com/rollup/rollup/pull/5224): chore(deps): update actions/setup-node action to v4 ( @renovate[bot])
- [#5225](https://github.com/rollup/rollup/pull/5225): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])

## 4.1.4

_2023-10-16_

### Bug Fixes

- Reduce sizes @rollup/browser and @rollup/wasm-node WASM artifacts (#5204)

### Pull Requests

- [#5204](https://github.com/rollup/rollup/pull/5204): perf: shrink wasm size by avoid importing browserslist ( @sapphi-red)

## 4.1.3

_2023-10-15_

### Bug Fixes

- Fix WASM build as hash function was not exported (#5203)

### Pull Requests

- [#5203](https://github.com/rollup/rollup/pull/5203): fix: export xxhashBase64Url from wasm (@sapphi-red)

## 4.1.2

_2023-10-15_

_Release did not finish successfully_

## 4.1.1

_2023-10-15_

### Bug Fixes

- Improve Node parsing performance (#5201)

### Pull Requests

- [#5201](https://github.com/rollup/rollup/pull/5201): perf: use mimalloc for bindings_napi (@sapphi-red)

## 4.1.0

_2023-10-14_

### Features

- Reduce memory usage of Rollup builds (#5133)

### Pull Requests

- [#5133](https://github.com/rollup/rollup/pull/5133): perf: reducing ast node memory overhead (@thebanjomatic)
- [#5177](https://github.com/rollup/rollup/pull/5177): chore: explicitly set rust toolchain channel (@cijiugechu)
- [#5179](https://github.com/rollup/rollup/pull/5179): Update migration guide for Rollup 4 (@lukastaegert)
- [#5180](https://github.com/rollup/rollup/pull/5180): Resolve clippy errors (@cijiugechu)
- [#5183](https://github.com/rollup/rollup/pull/5183): Add clippy to pipeline and fix remaining issues (@lukastaegert)
- [#5184](https://github.com/rollup/rollup/pull/5184): docs: fix code example for `onLog` (@tjenkinson)
- [#5186](https://github.com/rollup/rollup/pull/5186): Improve wording for native artifacts in migration guide ( @lukastaegert)
- [#5190](https://github.com/rollup/rollup/pull/5190): test: add verifyAst type (@TrickyPi)
- [#5196](https://github.com/rollup/rollup/pull/5196): chore(deps): update dependency rollup to v4 (@renovate[bot])
- [#5197](https://github.com/rollup/rollup/pull/5197): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])

## 4.0.2

_2023-10-06_

### Bug Fixes

- Fix annotation detection logic to not fail when a non-ASCII character precedes a double underscore (#5178)

### Pull Requests

- [#5178](https://github.com/rollup/rollup/pull/5178): Handle special characters before double underscores ( @lukastaegert)

## 4.0.1

_2023-10-06_

### Bug Fixes

- Do not panic on trailing semicolons after class methods (#5173)
- Add artifact for arm64 linux musl target (#5176)

### Pull Requests

- [#5172](https://github.com/rollup/rollup/pull/5172): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])
- [#5173](https://github.com/rollup/rollup/pull/5173): fix: ignores empty statements in class body that is returned by SWC parser (@TrickyPi)
- [#5176](https://github.com/rollup/rollup/pull/5176): Fix linux arm musl build (@lukastaegert)

## 4.0.0

_2023-10-05_

### BREAKING CHANGES

#### General Changes

- The minimal required Node version is now 18.0.0 (#5142)
- The browser build now relies on a WASM artifact that needs to be provided as well (#5073)
- The NodeJS build now relies on an optional native binary; for unsupported platforms, users can use the `@rollup/wasm-node` package that has the same interface as Rollup but relies on WASM artifacts (#5073)
- The `INVALID_IMPORT_ASSERTION` error code has been replaced with `INVALID_IMPORT_ATTRIBUTE` (#5073)
- Rollup will now warn for `@__PURE__` and `@__NO_SIDE_EFFECTS__` annotations in invalid locations (#5165)
- If an entry module starts with a shebang comment `#!...`, this comment will be prepended to the output for `es` and `cjs` formats (#5163)
- File hashes will now use url-safe base64 encoded hashes (#5155)
- The maximum hash length has been reduced to 22 characters (#5155)
- The `RollupWarning` type has been removed in favor of the `RollupLog` type (#5147)

#### Changes to Rollup Options

- Acorn plugins are no longer supported, the `acornInjectPlugins` option has been removed (#5073)
- The `acorn` option has been removed (#5073)
- `output.externalImportAssertions` has been deprecated in favor of `output.externalImportAttributes` (#5073)
- `inlineDynamicImports`, `manualChunks` and `preserveModules` have been removed on input option level: Please use the corresponding output options of the same names (#5143)
- Removed output options (#5143):
  - `output.experimentalDeepDynamicChunkOptimization`: This option is no longer needed as Rollup now always runs the full chunking algorithm
  - `output.dynamicImportFunction`: Use the `renderDynamicImport` plugin hook instead
  - `output.namespaceToStringTag`: Use `output.generatedCode.symbols` instead
  - `output.preferConst`: Use `output.generatedCode.constBindings` instead

#### Plugin API Changes

- For `this.resolve`, the default of the `skipSelf` option is now `true` (#5142)
- `this.parse` now only supports the `allowReturnOutsideFunction` option for now (#5073)
- Import assertions now use the [new import attribute AST structure](https://github.com/estree/estree/blob/master/experimental/import-attributes.md) ( #5073)
- "assertions" have been replaced with "attributes" in various places of the plugin interface (#5073)
- If the import of a module id is handled by the `load` hook of a plugin, `rollup.watch` no longer watches the actual file if the module id corresponds to a real path; if this is intended, then the plugin is responsible for calling `this.addWatchFile` for any dependency files (#5150)
- The normalized input options provided by `buildStart` and other hooks no longer contain an `onwarn` handler; plugins should use `onLog` instead (#5147)
- `this.moduleIds` has been removed from the plugin context: Use `this.getModuleIds()` instead (#5143)
- The `hasModuleSideEffects` flag has been removed from the `ModuleInfo` returned by `this.getModuleInfo()`: Use `moduleSideEffects` on the `ModuleInfo` instead (#5143)

### Features

- Improve parsing speed by switching to a native SWC-based parser (#5073)
- Rollup will now warn for `@__PURE__` and `@__NO_SIDE_EFFECTS__` annotations in invalid locations (#5165)
- The parser is now exposed as a separate export `parseAst` (#5169)

### Bug Fixes

- Rollup no longer tries to watch virtual files if their name corresponds to an actual file name; instead, plugins handle watching via `this.addWatchFile()` (#5150)

### Pull Requests

- [#5073](https://github.com/rollup/rollup/pull/5073): [v4.0] Switch parser to SWC and introduce native/WASM code ( @lukastaegert)
- [#5142](https://github.com/rollup/rollup/pull/5142): [v4.0] Set the default of skipSelf to true (@TrickyPi)
- [#5143](https://github.com/rollup/rollup/pull/5143): [v4.0] Remove deprecated features (@lukastaegert)
- [#5144](https://github.com/rollup/rollup/pull/5144): [v4.0] Imporve the performance of generating ast and rollup ast nodes (@TrickyPi)
- [#5147](https://github.com/rollup/rollup/pull/5147): [v4.0] Remove onwarn from normalized input options ( @lukastaegert)
- [#5150](https://github.com/rollup/rollup/pull/5150): [v4.0] feat: Do not watch files anymore if their content is returned by the load hook (@TrickyPi)
- [#5154](https://github.com/rollup/rollup/pull/5154): [v4.0] Add parse option to allow return outside function ( @lukastaegert)
- [#5155](https://github.com/rollup/rollup/pull/5155): [v4.0] feat: implement hashing content in Rust (@TrickyPi)
- [#5157](https://github.com/rollup/rollup/pull/5157): [v4.0] Handle empty exports (@lukastaegert)
- [#5160](https://github.com/rollup/rollup/pull/5160): chore(deps): lock file maintenance minor/patch updates ( @renovate[bot])
- [#5163](https://github.com/rollup/rollup/pull/5163): [v4.0] feat: preserve shebang in entry module for CJS and ESM outputs (@TrickyPi)
- [#5164](https://github.com/rollup/rollup/pull/5164): [v4.0] fix: also strip BOM from code strings in JS (@TrickyPi)
- [#5165](https://github.com/rollup/rollup/pull/5165): [v4.0] warn for invalid annotations (@lukastaegert)
- [#5168](https://github.com/rollup/rollup/pull/5168): [v4.0] Ensure we support new import attribute "with" syntax ( @lukastaegert)
- [#5169](https://github.com/rollup/rollup/pull/5169): [v4.0] Expose parser (@lukastaegert)

For previous changelogs, see

- [Rollup 3.x](./CHANGELOG-3.md)
- [Rollup 2.x](./CHANGELOG-2.md)
- [Rollup 1.x](./CHANGELOG-1.md)
- [Rollup 0.x](./CHANGELOG-0.md)
