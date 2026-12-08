import MagicString, { SourceMap } from 'magic-string';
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

export const createCodeEditor = (
	code: string,
	astBuffer: AstBuffer,
	includeScopes: boolean,
	includeRanges: boolean
): CodeEditor => new CodeEditorWithScopes(code, astBuffer, includeScopes, includeRanges);

class CodeEditorWithScopes extends MagicString {
	// Only read to build the scope tree if the editor includes scopes.
	readonly #astBuffer: AstBuffer;
	readonly #code: string;
	readonly #includeRanges: boolean;
	readonly #includeScopes: boolean;
	#rootScopes: readonly ScopeDescription[] | undefined;

	constructor(code: string, astBuffer: AstBuffer, includeScopes: boolean, includeRanges: boolean) {
		super(code);
		this.#astBuffer = astBuffer;
		this.#code = code;
		this.#includeRanges = includeRanges;
		this.#includeScopes = includeScopes;
		primeSourcemapLocations(this, getSourcemapLocations(astBuffer));
	}

	override generateMap(options?: CodeEditorMapOptions): SourceMap {
		if (!this.#includeScopes) {
			return super.generateMap(options);
		}
		const decoded = this.generateDecodedMap(options);
		const map = new SourceMap(decoded);
		attachSourcemapScopes(
			map,
			this.#includeRanges
				? generateSourcemapScopes(this.toString(), decoded.mappings, decoded.names, [
						{ bindings: null, roots: this.getRootScopes() }
					])
				: encodeScopesWithoutRanges(decoded.names, this.getRootScopes())
		);
		return map;
	}

	private getRootScopes(): readonly ScopeDescription[] {
		return (this.#rootScopes ??= getScopes(this.#astBuffer, this.#code));
	}
}
