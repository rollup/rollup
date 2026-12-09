import type Variable from '../ast/variables/Variable';
import type { ParseAndWalkScope } from '../rollup/types';
import type { SCOPE_KINDS } from './scopeConstants';
import type { Position } from './sourcemapScopes';

export type ScopeKind = (typeof SCOPE_KINDS)[number];

type SameUnion<First, Second> = [First] extends [Second]
	? [Second] extends [First]
		? true
		: never
	: never;

// Fails to compile when the generated kinds and the public union diverge.
export const scopeKindsMatchPublicType: SameUnion<ScopeKind, ParseAndWalkScope['kind']> = true;

export interface ScopeVariable {
	name: string;
	variable: Variable | null;
}

// A scope of the original code as consumed by the encoder, either derived from
// Rollup's analysis or read from the parser's AST buffer.
export interface ScopeDescription {
	children: ScopeDescription[];
	end: Position;
	isStackFrame: boolean;
	kind: string | null;
	name: string | null;
	start: Position;
	variables: ScopeVariable[];
}

export const getLineStarts = (code: string): number[] => {
	const lineStarts = [0];
	let lineStart = 0;
	while (true) {
		lineStart = code.indexOf('\n', lineStart);
		if (lineStart === -1) return lineStarts;
		lineStarts.push(++lineStart);
	}
};

export const getPosition = (lineStarts: readonly number[], offset: number): Position => {
	let lowerBound = 0;
	let upperBound = lineStarts.length - 1;
	while (lowerBound < upperBound) {
		const middle = (lowerBound + upperBound + 1) >> 1;
		if (lineStarts[middle] <= offset) {
			lowerBound = middle;
		} else {
			upperBound = middle - 1;
		}
	}
	return { column: offset - lineStarts[lowerBound], line: lowerBound };
};

export const sortChildrenByStart = (description: ScopeDescription): void => {
	description.children.sort(
		(child, other) => child.start.line - other.start.line || child.start.column - other.start.column
	);
	for (const child of description.children) {
		sortChildrenByStart(child);
	}
};
