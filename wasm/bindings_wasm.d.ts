/* tslint:disable */
/* eslint-disable */

export function parse(code: string, allow_return_outside_function: boolean, jsx: boolean, collect_scopes: boolean, collect_sourcemap_locations: boolean): Uint8Array;

export function parseAndWalkSync(code: string, allow_return_outside_function: boolean, jsx: boolean, walked_nodes_bitset: BigUint64Array, collect_scopes: boolean, collect_sourcemap_locations: boolean): Uint8Array;

export function xxhashBase16(input: Uint8Array): string;

export function xxhashBase36(input: Uint8Array): string;

export function xxhashBase64Url(input: Uint8Array): string;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly parse: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => void;
    readonly parseAndWalkSync: (a: number, b: number, c: number, d: number, e: number, f: any, g: number, h: number) => void;
    readonly xxhashBase16: (a: number, b: any) => void;
    readonly xxhashBase36: (a: number, b: any) => void;
    readonly xxhashBase64Url: (a: number, b: any) => void;
    readonly __wbindgen_export: (a: number, b: number, c: number) => void;
    readonly __wbindgen_export2: (a: number, b: number) => number;
    readonly __wbindgen_export3: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_add_to_stack_pointer: (a: number) => number;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
