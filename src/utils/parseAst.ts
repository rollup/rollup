import { parse, parseAsync } from '../../native';
import type {
	DeserializeAst,
	DeserializeLazyAst,
	ParseAst,
	ParseAstAsync,
	ParseLazyAst,
	ParseLazyAstAsync,
	ParseOptions,
	ParseResult,
	PluginParse,
	PluginParseOptions
} from '../rollup/types';
import { getAstPosition } from './bufferInventory';
import { deserializeAstBuffer } from './bufferToAst';
import { deserializeLazyAstBuffer } from './bufferToLazyAst';
import { createParsedCodeEditor, shouldIncludeEditorScopes } from './codeEditor';
import type { AstBuffer } from './getAstBuffer';
import { getAstBuffer } from './getAstBuffer';

export { serializeAst } from './astToBuffer';
export { parseAndWalk } from './parseAndWalk';

interface ParsedBuffer {
	astBuffer: AstBuffer;
	includeScopes: boolean;
	withCodeEditor: boolean;
}

export const deserializeAst: DeserializeAst = buffer => {
	const astBuffer = getAstBuffer(buffer);
	return deserializeAstBuffer(astBuffer, getAstPosition(astBuffer));
};

export const deserializeLazyAst: DeserializeLazyAst = buffer => {
	const astBuffer = getAstBuffer(buffer);
	return deserializeLazyAstBuffer(astBuffer, getAstPosition(astBuffer));
};

const parseBuffer = (
	input: string,
	options: ParseOptions,
	getScopesDefault: () => boolean
): ParsedBuffer => {
	const { allowReturnOutsideFunction = false, codeEditor = false, jsx = false } = options;
	const includeScopes = shouldIncludeEditorScopes(codeEditor, getScopesDefault);
	const withCodeEditor = Boolean(codeEditor);
	return {
		astBuffer: getAstBuffer(
			parse(input, allowReturnOutsideFunction, jsx, includeScopes, withCodeEditor)
		),
		includeScopes,
		withCodeEditor
	};
};

const parseBufferAsync = async (
	input: string,
	options: ParseOptions,
	getScopesDefault: () => boolean
): Promise<ParsedBuffer> => {
	const { allowReturnOutsideFunction = false, codeEditor = false, jsx = false } = options;
	const includeScopes = shouldIncludeEditorScopes(codeEditor, getScopesDefault);
	const withCodeEditor = Boolean(codeEditor);
	return {
		astBuffer: getAstBuffer(
			await parseAsync(input, allowReturnOutsideFunction, jsx, includeScopes, withCodeEditor)
		),
		includeScopes,
		withCodeEditor
	};
};

function createParseResult<Ast>(
	input: string,
	astBuffer: AstBuffer,
	node: Ast,
	withCodeEditor: boolean,
	includeScopes: boolean,
	includeRanges: boolean
): ParseResult<Ast> {
	return withCodeEditor
		? {
				ast: node,
				codeEditor: createParsedCodeEditor(input, astBuffer, includeScopes, includeRanges)
			}
		: node;
}

const deserializeAstWithPosition = (astBuffer: AstBuffer) =>
	deserializeAstBuffer(astBuffer, getAstPosition(astBuffer));

const deserializeLazyAstWithPosition = (astBuffer: AstBuffer) =>
	deserializeLazyAstBuffer(astBuffer, getAstPosition(astBuffer));

export const createParseAst = (getScopesDefault: () => boolean, includeRanges: boolean): ParseAst =>
	((input: string, options: ParseOptions = {}) => {
		const { astBuffer, includeScopes, withCodeEditor } = parseBuffer(
			input,
			options,
			getScopesDefault
		);
		return createParseResult(
			input,
			astBuffer,
			deserializeAstWithPosition(astBuffer),
			withCodeEditor,
			includeScopes,
			includeRanges
		);
	}) as ParseAst;

const createParseAstAsync = (
	getScopesDefault: () => boolean,
	includeRanges: boolean
): ParseAstAsync =>
	(async (input: string, options: ParseOptions = {}) => {
		const { astBuffer, includeScopes, withCodeEditor } = await parseBufferAsync(
			input,
			options,
			getScopesDefault
		);
		return createParseResult(
			input,
			astBuffer,
			deserializeAstWithPosition(astBuffer),
			withCodeEditor,
			includeScopes,
			includeRanges
		);
	}) as ParseAstAsync;

// Plugins can parse asynchronously, so the hook context needs both parsers.
export const createParse = (getScopesDefault: () => boolean): PluginParse => {
	const parseSync = createParseAst(getScopesDefault, false);
	const parseAsync = createParseAstAsync(getScopesDefault, false);
	return ((input: string, options?: PluginParseOptions) =>
		options?.async
			? parseAsync(input, options as ParseOptions)
			: parseSync(input, options as ParseOptions)) as PluginParse;
};

const createParseLazyAst = (
	getScopesDefault: () => boolean,
	includeRanges: boolean
): ParseLazyAst =>
	((input: string, options: ParseOptions = {}) => {
		const { astBuffer, includeScopes, withCodeEditor } = parseBuffer(
			input,
			options,
			getScopesDefault
		);
		return createParseResult(
			input,
			astBuffer,
			deserializeLazyAstWithPosition(astBuffer),
			withCodeEditor,
			includeScopes,
			includeRanges
		);
	}) as ParseLazyAst;

const createParseLazyAstAsync = (
	getScopesDefault: () => boolean,
	includeRanges: boolean
): ParseLazyAstAsync =>
	(async (input: string, options: ParseOptions = {}) => {
		const { astBuffer, includeScopes, withCodeEditor } = await parseBufferAsync(
			input,
			options,
			getScopesDefault
		);
		return createParseResult(
			input,
			astBuffer,
			deserializeLazyAstWithPosition(astBuffer),
			withCodeEditor,
			includeScopes,
			includeRanges
		);
	}) as ParseLazyAstAsync;

export const parseAst = createParseAst(() => false, true);
export const parseAstAsync = createParseAstAsync(() => false, true);
export const parseLazyAst = createParseLazyAst(() => false, true);
export const parseLazyAstAsync = createParseLazyAstAsync(() => false, true);
