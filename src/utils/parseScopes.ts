import { corruptedBufferError, getScopePositions } from './bufferInventory';
import { IDENTIFIER_NAME_OFFSET } from './bufferToLazyAst';
import type { AstBuffer } from './getAstBuffer';
import {
	SCOPE_DECLARATION_COUNT_OFFSET,
	SCOPE_DECLARATIONS_OFFSET,
	SCOPE_END_OFFSET,
	SCOPE_KIND_OFFSET,
	SCOPE_KINDS,
	SCOPE_NAME_POSITION_OFFSET,
	SCOPE_PARENT_OFFSET,
	SCOPE_START_OFFSET
} from './scopeConstants';
import {
	getLineStarts,
	getPosition,
	type ScopeDescription,
	type ScopeKind,
	sortChildrenByStart
} from './scopeDescriptions';
import type { Position } from './sourcemapScopes';

export interface ParsedScope {
	end: Position;
	kind: ScopeKind;
	name: string | null;
	parentPosition: number;
	start: Position;
	variables: string[];
}

const getKind = (kind: number): ScopeKind => {
	const scopeKind = SCOPE_KINDS[kind];
	if (!scopeKind) {
		throw corruptedBufferError(`unknown scope kind ${kind}`);
	}
	return scopeKind;
};

const getName = (astBuffer: AstBuffer, namePosition: number): string | null =>
	namePosition === 0
		? null
		: astBuffer.convertString(astBuffer[namePosition + IDENTIFIER_NAME_OFFSET]);

const getDeclaredVariableNames = (astBuffer: AstBuffer, scopePosition: number): string[] => {
	const declarationCount = astBuffer[scopePosition + SCOPE_DECLARATION_COUNT_OFFSET];
	const variableNames: string[] = [];
	const knownNames = new Set<string>();
	for (let index = 0; index < declarationCount; index++) {
		const declarationPosition = astBuffer[scopePosition + SCOPE_DECLARATIONS_OFFSET + index];
		const name = astBuffer.convertString(astBuffer[declarationPosition + IDENTIFIER_NAME_OFFSET]);
		if (!knownNames.has(name)) {
			knownNames.add(name);
			variableNames.push(name);
		}
	}
	return variableNames;
};

export const readScope = (
	astBuffer: AstBuffer,
	scopePosition: number,
	lineStarts: readonly number[]
): ParsedScope => ({
	end: getPosition(lineStarts, astBuffer[scopePosition + SCOPE_END_OFFSET]),
	kind: getKind(astBuffer[scopePosition + SCOPE_KIND_OFFSET]),
	name: getName(astBuffer, astBuffer[scopePosition + SCOPE_NAME_POSITION_OFFSET]),
	parentPosition: astBuffer[scopePosition + SCOPE_PARENT_OFFSET],
	start: getPosition(lineStarts, astBuffer[scopePosition + SCOPE_START_OFFSET]),
	variables: getDeclaredVariableNames(astBuffer, scopePosition)
});

const describeScope = (scope: ParsedScope): ScopeDescription => ({
	children: [],
	end: scope.end,
	isStackFrame: scope.kind === 'module' || scope.kind === 'function',
	kind: scope.kind,
	name: scope.name,
	start: scope.start,
	variables: scope.variables.map(name => ({ name, variable: null }))
});

const countScopes = (scope: ScopeDescription): number => {
	let count = 1;
	for (const child of scope.children) {
		count += countScopes(child);
	}
	return count;
};

export const getScopes = (astBuffer: AstBuffer, code: string): ScopeDescription[] => {
	const scopePositions = getScopePositions(astBuffer);
	if (!scopePositions) {
		throw corruptedBufferError('the scope positions section is missing');
	}
	const lineStarts = getLineStarts(code);
	const descriptionsByPosition = new Map<number, ScopeDescription>();
	for (const scopePosition of scopePositions) {
		descriptionsByPosition.set(
			scopePosition,
			describeScope(readScope(astBuffer, scopePosition, lineStarts))
		);
	}
	const rootScopes: ScopeDescription[] = [];
	for (const scopePosition of scopePositions) {
		const description = descriptionsByPosition.get(scopePosition)!;
		const parentPosition = astBuffer[scopePosition + SCOPE_PARENT_OFFSET];
		if (parentPosition === 0) {
			rootScopes.push(description);
			continue;
		}
		const parent = descriptionsByPosition.get(parentPosition);
		if (!parent) {
			throw corruptedBufferError(`scope parent ${parentPosition} is not in the scope positions`);
		}
		parent.children.push(description);
	}
	if (rootScopes.length !== 1) {
		throw corruptedBufferError(
			`the scope positions must describe exactly one root scope but have ${rootScopes.length}`
		);
	}
	const [rootScope] = rootScopes;
	// Records that only have parents applied to each other cannot be reached from
	// the root, and a reachable scope cannot form a cycle.
	if (countScopes(rootScope) !== scopePositions.length) {
		throw corruptedBufferError('the scope positions describe scopes that are not reachable');
	}
	sortChildrenByStart(rootScope);
	return rootScopes;
};
