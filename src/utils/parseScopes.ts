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
	type ScopeKind
} from './scopeDescriptions';

export interface ParsedScope {
	end: number;
	kind: ScopeKind;
	name: string | null;
	parentPosition: number;
	start: number;
	variables: readonly string[];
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

export const readScope = (astBuffer: AstBuffer, scopePosition: number): ParsedScope => ({
	end: astBuffer[scopePosition + SCOPE_END_OFFSET],
	kind: getKind(astBuffer[scopePosition + SCOPE_KIND_OFFSET]),
	name: getName(astBuffer, astBuffer[scopePosition + SCOPE_NAME_POSITION_OFFSET]),
	parentPosition: astBuffer[scopePosition + SCOPE_PARENT_OFFSET],
	start: astBuffer[scopePosition + SCOPE_START_OFFSET],
	variables: getDeclaredVariableNames(astBuffer, scopePosition)
});

const describeScope = (scope: ParsedScope, lineStarts: readonly number[]): ScopeDescription => ({
	children: [],
	end: getPosition(lineStarts, scope.end),
	isStackFrame: scope.kind === 'function',
	kind: scope.kind,
	name: scope.name,
	start: getPosition(lineStarts, scope.start),
	variables: scope.variables.map(name => ({ name, variable: null }))
});

export const getScopes = (astBuffer: AstBuffer, code: string): ScopeDescription[] => {
	const scopePositions = getScopePositions(astBuffer);
	if (!scopePositions) {
		throw corruptedBufferError('the scope positions section is missing');
	}
	if (scopePositions.length === 0) {
		throw corruptedBufferError('the scope positions section is empty');
	}
	const lineStarts = getLineStarts(code);
	const descriptionsByPosition = new Map<number, ScopeDescription>();
	// The parser appends a record when a scope ends, so the module scope is the
	// last record and the parent of every scope is described before the scope
	// itself, which leaves no room for cycles or unreachable scopes.
	const rootPosition = scopePositions[scopePositions.length - 1];
	const rootScope = describeScope(readScope(astBuffer, rootPosition), lineStarts);
	descriptionsByPosition.set(rootPosition, rootScope);
	for (let index = scopePositions.length - 2; index >= 0; index--) {
		const scopePosition = scopePositions[index];
		const scope = readScope(astBuffer, scopePosition);
		const description = describeScope(scope, lineStarts);
		const parent = descriptionsByPosition.get(scope.parentPosition);
		if (!parent) {
			throw corruptedBufferError(
				`scope ${scopePosition} is not recorded before its parent ${scope.parentPosition}`
			);
		}
		parent.children.push(description);
		descriptionsByPosition.set(scopePosition, description);
	}
	// Reading the records backwards appends siblings in reverse order.
	for (const description of descriptionsByPosition.values()) {
		description.children.reverse();
	}
	return [rootScope];
};
