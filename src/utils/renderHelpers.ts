import type MagicString from 'magic-string';
import type { Node, StatementNode } from '../ast/nodes/shared/Node';
import type Variable from '../ast/variables/Variable';
import type { ImportAttributesKey, InternalModuleFormat } from '../rollup/types';
import type { GenerateCodeSnippets } from './generateCodeSnippets';
import type { PluginDriver } from './PluginDriver';
import { treeshakeNode } from './treeshakeNode';

export interface RenderOptions {
	accessedDocumentCurrentScript: boolean;
	accessedIsNode: boolean;
	exportNamesByVariable: Map<Variable, string[]>;
	format: InternalModuleFormat;
	freeze: boolean;
	indent: string;
	importAttributesKey: ImportAttributesKey;
	pluginDriver: PluginDriver;
	snippets: GenerateCodeSnippets;
	symbols: boolean;
	useOriginalName: ((variable: Variable) => boolean) | null;
}

export interface NodeRenderOptions {
	end?: number;
	isCalleeOfRenderedParent?: boolean;
	isNoStatement?: boolean;
	isShorthandProperty?: boolean;
	jsxMode?: 'preserve' | 'classic' | 'automatic';
	preventASI?: boolean;
	/* Indicates if the direct parent of an element changed.
	Necessary for determining the "this" context of callees. */
	renderedParentType?: string;
	/* Indicates if the parent or ancestor surrounding an element has changed and what it changed to.
	Necessary for adding parentheses. */
	renderedSurroundingElement?: string;
	start?: number;
}

export const NO_SEMICOLON: NodeRenderOptions = { isNoStatement: true };

const LINE_COMMENT_END = /[\n\r\u2028\u2029]|$/g;

// This assumes there are only white-space and comments between start and the string we are looking for
export function findFirstOccurrenceOutsideComment(
	code: string,
	searchString: string,
	start = 0
): number {
	let searchPos = code.indexOf(searchString, start);
	while (true) {
		start = code.indexOf('/', start);
		if (start === -1 || start >= searchPos) return searchPos;
		const characterAfterSlash = code[start + 1];
		start += 2;

		// With our assumption, '/' always starts a comment. Determine comment type:
		if (characterAfterSlash === '/') {
			LINE_COMMENT_END.lastIndex = start;
			start = LINE_COMMENT_END.exec(code)!.index;
		} else {
			start = code.indexOf('*/', start) + 2;
		}
		if (start > searchPos) {
			searchPos = code.indexOf(searchString, start);
		}
	}
}

const NON_WHITESPACE = /\S/g;

export function findNonWhiteSpace(code: string, index: number): number {
	NON_WHITESPACE.lastIndex = index;
	const result = NON_WHITESPACE.exec(code)!;
	return result.index;
}

const WHITESPACE = /\s/;
const COMMENT = /\/\*[\s\S]*?\*\/|\/\/[^\n\r\u2028\u2029]*/g;

export function findRemovableWhitespaceBeforeOperator(
	code: string,
	expressionEnd: number,
	operatorStart: number
): number {
	let whitespaceStart = operatorStart;
	while (whitespaceStart > expressionEnd && WHITESPACE.test(code[whitespaceStart - 1])) {
		whitespaceStart--;
	}
	if (expressionEnd >= whitespaceStart) return whitespaceStart;
	const beforeWhitespace = code.slice(expressionEnd, whitespaceStart);
	const lastComment = beforeWhitespace.match(COMMENT)?.at(-1);
	return lastComment?.startsWith('//') && beforeWhitespace.endsWith(lastComment)
		? operatorStart
		: whitespaceStart;
}

// CR, LS and PS end a line just like LF. If one of them separates two
// statements and is not found, it is removed together with a tree-shaken
// statement after it, joining the statements around it.
const LINE_TERMINATOR = /[\n\r\u2028\u2029]/g;

function findLineTerminator(code: string, start: number): number {
	LINE_TERMINATOR.lastIndex = start;
	return LINE_TERMINATOR.exec(code)?.index ?? -1;
}

// A CRLF pair is one line break and must be removed as one. Removing only the
// LF leaves the CR, which is still a line terminator, so ASI fires anyway and
// the operand after a `return` or `throw` becomes dead code.
function getLineBreakEnd(code: string, lineBreakPos: number): number {
	return code.charCodeAt(lineBreakPos) === 13 /*"\r"*/ &&
		code.charCodeAt(lineBreakPos + 1) === 10 /*"\n"*/
		? lineBreakPos + 2
		: lineBreakPos + 1;
}

// This assumes "code" only contains white-space and comments
// Returns position of line-comment if applicable
export function findFirstLineBreakOutsideComment(code: string): [number, number] {
	let lineBreakPos,
		charCodeAfterSlash,
		start = 0;
	lineBreakPos = findLineTerminator(code, start);
	while (true) {
		start = code.indexOf('/', start);
		if (start === -1 || start > lineBreakPos)
			return [lineBreakPos, getLineBreakEnd(code, lineBreakPos)];

		// With our assumption, '/' always starts a comment. Determine comment type:
		charCodeAfterSlash = code.charCodeAt(start + 1);
		if (charCodeAfterSlash === 47 /*"/"*/) return [start, getLineBreakEnd(code, lineBreakPos)];
		start = code.indexOf('*/', start + 2) + 2;
		if (start > lineBreakPos) {
			lineBreakPos = findLineTerminator(code, start);
		}
	}
}

export function renderStatementList(
	statements: readonly StatementNode[],
	code: MagicString,
	start: number,
	end: number,
	options: RenderOptions
): void {
	let currentNode, currentNodeStart, currentNodeNeedsBoundaries, nextNodeStart;
	let nextNode = statements[0];
	let nextNodeNeedsBoundaries = !nextNode.included || nextNode.needsBoundaries;
	if (nextNodeNeedsBoundaries) {
		nextNodeStart =
			start + findFirstLineBreakOutsideComment(code.original.slice(start, nextNode.start))[1];
	}

	for (let nextIndex = 1; nextIndex <= statements.length; nextIndex++) {
		currentNode = nextNode;
		currentNodeStart = nextNodeStart;
		currentNodeNeedsBoundaries = nextNodeNeedsBoundaries;
		nextNode = statements[nextIndex];
		nextNodeNeedsBoundaries =
			nextNode === undefined ? false : !nextNode.included || nextNode.needsBoundaries;
		if (currentNodeNeedsBoundaries || nextNodeNeedsBoundaries) {
			nextNodeStart =
				currentNode.end +
				findFirstLineBreakOutsideComment(
					code.original.slice(currentNode.end, nextNode === undefined ? end : nextNode.start)
				)[1];
			if (currentNode.included) {
				if (currentNodeNeedsBoundaries) {
					currentNode.render(code, options, {
						end: nextNodeStart,
						start: currentNodeStart
					});
				} else {
					currentNode.render(code, options);
				}
			} else {
				treeshakeNode(currentNode, code, currentNodeStart!, nextNodeStart);
			}
		} else {
			currentNode.render(code, options);
		}
	}
}

// This assumes that the first character is not part of the first node
export function getCommaSeparatedNodesWithBoundaries<N extends Node>(
	nodes: readonly N[],
	code: MagicString,
	start: number,
	end: number
): {
	contentEnd: number;
	end: number;
	node: N;
	separator: number | null;
	start: number;
}[] {
	const splitUpNodes = [];
	let node, nextNodeStart, contentEnd, char;
	let separator = start - 1;

	for (const nextNode of nodes) {
		if (node !== undefined) {
			separator =
				node.end +
				findFirstOccurrenceOutsideComment(code.original.slice(node.end, nextNode.start), ',');
		}
		nextNodeStart = contentEnd =
			separator +
			1 +
			findFirstLineBreakOutsideComment(code.original.slice(separator + 1, nextNode.start))[1];
		while (
			((char = code.original.charCodeAt(nextNodeStart)),
			char === 32 /*" "*/ || char === 9 /*"\t"*/ || char === 10 /*"\n"*/ || char === 13) /*"\r"*/
		)
			nextNodeStart++;
		if (node !== undefined) {
			splitUpNodes.push({
				contentEnd,
				end: nextNodeStart,
				node,
				separator,
				start
			});
		}
		node = nextNode;
		start = nextNodeStart;
	}
	splitUpNodes.push({
		contentEnd: end,
		end,
		node: node as N,
		separator: null,
		start
	});
	return splitUpNodes;
}

// This assumes there are only white-space and comments between start and end
export function removeLineBreaks(code: MagicString, start: number, end: number): void {
	while (start < end) {
		const text = code.original.slice(start, end);
		const [removeStart, removeEnd] = findFirstLineBreakOutsideComment(text);

		// Earlier line breaks are inside block comments but still trigger ASI.
		// Replace them with spaces so that '*' and '/' cannot form a closing delimiter.
		const comments = removeStart === -1 ? text : text.slice(0, removeStart);
		let position = findLineTerminator(comments, 0);
		while (position !== -1) {
			const next = getLineBreakEnd(comments, position);
			code.overwrite(start + position, start + next, ' ');
			position = findLineTerminator(comments, next);
		}

		if (removeStart === -1) {
			break;
		}
		code.remove(start + removeStart, (start += removeEnd));
	}
}
