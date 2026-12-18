import MagicString, { type DecodedSourceMap, SourceMap } from 'magic-string';
import type { CodeEditor, CodeEditorMapOptions, CodeEditorOptions } from '../rollup/types';
import { corruptedBufferError, getSourcemapLocations } from './bufferInventory';
import {
	attachSourcemapScopes,
	encodeScopesWithoutRanges,
	generateSourcemapScopes
} from './generateSourcemapScopes';
import type { AstBuffer } from './getAstBuffer';
import { getScopes } from './parseScopes';
import type { ScopeDescription } from './scopeDescriptions';

interface MagicStringWithSourcemapLocations extends MagicString {
	sourcemapLocations: { bits: Uint32Array };
}

// The locations are a hidden field of MagicString that is only read when
// generating a map without "hires". A view into the parsed buffer keeps the
// whole buffer alive, so callers that would otherwise release it pass a copy.
export function primeSourcemapLocations(
	magicString: MagicString,
	sourcemapLocations: Uint32Array | null | undefined
): void {
	if (!sourcemapLocations) {
		throw corruptedBufferError('the sourcemap locations section is missing');
	}
	// Ensures MagicString's internal BitSet exists; it must be a real BitSet as
	// clone() relies on its prototype.
	magicString.addSourcemapLocation(0);
	(magicString as MagicStringWithSourcemapLocations).sourcemapLocations.bits = sourcemapLocations;
}

export const shouldIncludeEditorScopes = (
	codeEditor: boolean | CodeEditorOptions,
	getScopesDefault: () => boolean
): boolean => {
	if (!codeEditor) {
		return false;
	}
	const scopes = codeEditor === true ? undefined : codeEditor.scopes;
	return scopes === undefined || scopes === 'auto' ? getScopesDefault() : scopes;
};

export const createParsedCodeEditor = (
	code: string,
	astBuffer: AstBuffer,
	includeScopes: boolean,
	includeRanges: boolean
): CodeEditor => new CodeEditorWithScopes(code, astBuffer, includeScopes, includeRanges);

class CodeEditorWithScopes extends MagicString {
	readonly #includeRanges: boolean;
	readonly #rootScopes: readonly ScopeDescription[] | null;

	constructor(code: string, astBuffer: AstBuffer, includeScopes: boolean, includeRanges: boolean) {
		super(code);
		// The scope tree and the sourcemap locations are the only parts of the parsed
		// buffer the editor needs, and it must not keep the buffer alive.
		this.#includeRanges = includeRanges;
		this.#rootScopes = includeScopes ? getScopes(astBuffer, code) : null;
		primeSourcemapLocations(this, getSourcemapLocations(astBuffer)?.slice());
	}

	override generateMap(options?: CodeEditorMapOptions): SourceMap {
		if (!this.#rootScopes) {
			return super.generateMap(options);
		}
		const decoded = this.generateDecodedMap(options);
		const map = new SourceMap(decoded);
		attachSourcemapScopes(
			map,
			this.#includeRanges
				? generateSourcemapScopes(this.toString(), decoded.mappings, decoded.names, [
						{ bindings: null, roots: this.#rootScopes }
					])
				: encodeScopesWithoutRanges(decoded.names, this.#rootScopes)
		);
		return map;
	}
}

export const createCodeEditor = (code: string): CodeEditor => new WordBoundaryCodeEditor(code);

class WordBoundaryCodeEditor extends MagicString {
	override generateDecodedMap(options?: CodeEditorMapOptions): DecodedSourceMap {
		return super.generateDecodedMap({ ...options, hires: 'boundary' });
	}

	override generateMap(options?: CodeEditorMapOptions): SourceMap {
		return super.generateMap({ ...options, hires: 'boundary' });
	}
}
