## Test cases

The `.map` files and their `.map.golden` decoded expectations were copied unmodified from the `decoding/scopes` vectors of https://github.com/tc39/source-map-tests/tree/9ea66b4/decoding/scopes and serve as conformance fixtures for the encoder and the decoder of the ECMA-426 source map scopes.

The vectors `range-call-site` and `sub-range-values` are not vendored because Rollup neither emits call sites nor binds variables in sub-ranges. The encodings of `sibling-ranges` and `sibling-ranges-2` are asserted against canonicalised versions in `index.ts`: the first contains a surplus VLQ in its third top-level range, the second spreads the ranges of a single document over three strings.

- **empty-scopes-field**: Empty original scopes field
- **nil-scopes**: Multiple null original scopes
- **close-start-end-position-scopes**: Scopes with very close start and end positions
- **single-root-original-scope**: A single global root original scope
- **nested-scopes**: Nested original scopes representing functions and blocks
- **sibling-scopes**: Multiple sibling top-level functions
- **scope-variables**: Scopes containing variable declarations
- **multiple-root-original-scopes-with-nil**: Multiple global root scopes with a null scope in between
- **multiple-root-original-scopes-in-one-file**: Multiple global root scopes in a single source
- **sibling-ranges**: Multiple sibling root ranges
- **sibling-ranges-2**: Multiple sibling root ranges across two sources
- **nested-ranges**: A root range with a nested function range
- **range-values**: A root range with a non-function range with bindings
- **hidden-ranges**: A function range corresponding to an original block scope
