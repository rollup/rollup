use js_sys::{BigUint64Array, Uint8Array};
use parse_ast::parse_ast;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn parse(
  code: String,
  allow_return_outside_function: bool,
  jsx: bool,
  collect_scopes: bool,
  collect_sourcemap_locations: bool,
) -> Vec<u8> {
  console_error_panic_hook::set_once();
  parse_ast(
    code,
    allow_return_outside_function,
    jsx,
    None,
    collect_scopes,
    collect_sourcemap_locations,
  )
}

#[wasm_bindgen(js_name=parseAndWalkSync)]
pub fn parse_and_walk_sync(
  code: String,
  allow_return_outside_function: bool,
  jsx: bool,
  walked_nodes_bitset: BigUint64Array,
  collect_scopes: bool,
  collect_sourcemap_locations: bool,
) -> Vec<u8> {
  console_error_panic_hook::set_once();
  // The bitset is read by value so its words are interpreted as u64 values
  // regardless of the host's byte order.
  parse_ast(
    code,
    allow_return_outside_function,
    jsx,
    Some(&[
      walked_nodes_bitset.get_index(0),
      walked_nodes_bitset.get_index(1),
    ]),
    collect_scopes,
    collect_sourcemap_locations,
  )
}

#[wasm_bindgen(js_name=xxhashBase64Url)]
pub fn xxhash_base64_url(input: Uint8Array) -> String {
  console_error_panic_hook::set_once();
  xxhash::xxhash_base64_url(&input.to_vec())
}

#[wasm_bindgen(js_name=xxhashBase36)]
pub fn xxhash_base36(input: Uint8Array) -> String {
  console_error_panic_hook::set_once();
  xxhash::xxhash_base36(&input.to_vec())
}

#[wasm_bindgen(js_name=xxhashBase16)]
pub fn xxhash_base16(input: Uint8Array) -> String {
  console_error_panic_hook::set_once();
  xxhash::xxhash_base16(&input.to_vec())
}
