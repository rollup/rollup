import MagicString, { SourceMap } from 'magic-string';
import type { CodeEditor, CodeEditorMapOptions } from '../rollup/types';
import { corruptedBufferError, getSourcemapLocations } from './bufferInventory';
import { attachSourcemapScopes, generateSourcemapScopes } from './generateSourcemapScopes';
import type { AstBuffer } from './getAstBuffer';
import { getScopes } from './parseScopes';
import type { ScopeDescription } from './scopeDescriptions';

interface MagicStringWithSourcemapLocations extends MagicString {
	sourcemapLocations: { bits: Uint32Array };
}

// The locations are a hidden field of MagicString that is only read when
// generating a map without "hires". A module keeps its parsed buffer alive, so
// the section can be installed without copying it.
export function primeSourcemapLocations(
	magicString: MagicString,
	sourcemapLocations: Uint32Array | null
): void {
	if (!sourcemapLocations) {
		throw corruptedBufferError('the sourcemap locations section is missing');
	}
	(magicString as MagicStringWithSourcemapLocations).sourcemapLocations.bits = sourcemapLocations;
}

export const createCodeEditor = (code: string, astBuffer: AstBuffer): CodeEditor =>
	new CodeEditorWithScopes(code, astBuffer);

class CodeEditorWithScopes extends MagicString {
	// Only read to build the scope tree, which happens once a map with scopes is requested.
	readonly #astBuffer: AstBuffer;
	readonly #code: string;
	#rootScopes: readonly ScopeDescription[] | undefined;

	constructor(code: string, astBuffer: AstBuffer) {
		super(code);
		this.#astBuffer = astBuffer;
		this.#code = code;
		primeSourcemapLocations(this, getSourcemapLocations(astBuffer));
	}

	override generateMap(options?: CodeEditorMapOptions): SourceMap {
		if (!options?.scopes) {
			return super.generateMap(options);
		}
		const decoded = this.generateDecodedMap(options);
		const encoded = generateSourcemapScopes(this.toString(), decoded.mappings, decoded.names, [
			{ bindings: null, roots: (this.#rootScopes ??= getScopes(this.#astBuffer, this.#code)) }
		]);
		const map = new SourceMap(decoded);
		attachSourcemapScopes(map, encoded);
		return map;
	}
}
