// https://tc39.es/ecma426/branch/proposal-scopes/#scopes-structure
export interface Position {
	column: number;
	line: number;
}

export interface OriginalScope {
	children: OriginalScope[];
	end: Position;
	isStackFrame: boolean;
	kind?: string;
	name?: string;
	start: Position;
	variables: string[];
}

export type StackFrameType = 'hidden' | 'none' | 'original';

export interface GeneratedRange {
	bindings?: (string | null)[];
	children: GeneratedRange[];
	definition?: OriginalScope;
	end: Position;
	stackFrameType?: StackFrameType;
	start: Position;
}

export interface ScopesInfo {
	names: readonly string[];
	ranges: GeneratedRange[];
	scopes: (OriginalScope[] | null)[];
}

export interface EncodedScopes {
	names: string[];
	ranges: string[];
	scopes: (string | null)[];
}

const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

const ORIGINAL_SCOPE_FLAG_HAS_NAME = 1;
const ORIGINAL_SCOPE_FLAG_HAS_KIND = 2;
const ORIGINAL_SCOPE_FLAG_IS_STACK_FRAME = 4;

const ITEM_ORIGINAL_SCOPE_START = 'B';
const ITEM_ORIGINAL_SCOPE_END = 'C';
const ITEM_ORIGINAL_SCOPE_VARIABLES = 'D';

const GENERATED_RANGE_FLAG_HAS_LINE = 1;
const GENERATED_RANGE_FLAG_HAS_DEFINITION = 2;
const GENERATED_RANGE_FLAG_IS_STACK_FRAME = 4;
const GENERATED_RANGE_FLAG_IS_HIDDEN = 8;

const ITEM_GENERATED_RANGE_START = 'E';
const ITEM_GENERATED_RANGE_END = 'F';
const ITEM_GENERATED_RANGE_BINDINGS = 'G';

const encodeUnsigned = (value: number): string => {
	if (!Number.isSafeInteger(value) || value < 0) {
		throw new Error(`Cannot encode the value ${value} as an unsigned VLQ.`);
	}
	let remaining = value;
	let encoded = '';
	do {
		let digit = remaining % 32;
		remaining = Math.floor(remaining / 32);
		if (remaining > 0) {
			digit += 32;
		}
		encoded += BASE64_ALPHABET[digit];
	} while (remaining > 0);
	return encoded;
};

const encodeSigned = (value: number): string =>
	encodeUnsigned(value < 0 ? -value * 2 + 1 : value * 2);

interface PositionIncrements {
	columnIncrement: number;
	lineIncrement: number;
}

class PositionState {
	column = 0;
	line = 0;

	advanceTo({ column, line }: Position): PositionIncrements {
		const lineIncrement = line - this.line;
		const columnIncrement = lineIncrement === 0 ? column - this.column : column;
		this.line = line;
		this.column = column;
		return { columnIncrement, lineIncrement };
	}
}

const encodeOriginalScopePosition = ({
	columnIncrement,
	lineIncrement
}: PositionIncrements): string => encodeUnsigned(lineIncrement) + encodeUnsigned(columnIncrement);

const encodeGeneratedRangePosition = ({
	columnIncrement,
	lineIncrement
}: PositionIncrements): string =>
	lineIncrement === 0
		? encodeUnsigned(columnIncrement)
		: encodeUnsigned(lineIncrement) + encodeUnsigned(columnIncrement);

interface SourceScopesState {
	kindIndex: number;
	nameIndex: number;
	positionState: PositionState;
	scopeIndex: number;
	sourceIndex: number;
	variableIndex: number;
}

interface RangesState {
	definitionScopeIndex: number;
	definitionSourceIndex: number;
	positionState: PositionState;
}

export const encodeScopes = ({ names, ranges, scopes }: ScopesInfo): EncodedScopes => {
	const encoder = new ScopesEncoder(names);
	const encodedScopes = scopes.map((rootScopes, sourceIndex) =>
		encoder.encodeSourceScopes(rootScopes, sourceIndex)
	);
	const encodedRanges = encoder.encodeRanges(ranges);
	return { names: encoder.names, ranges: encodedRanges, scopes: encodedScopes };
};

class ScopesEncoder {
	#definitionPositions = new Map<OriginalScope, { scopeIndex: number; sourceIndex: number }>();
	#nameIndexes = new Map<string, number>();
	#names: string[];

	constructor(names: readonly string[]) {
		this.#names = [...names];
		for (const [index, name] of names.entries()) {
			if (!this.#nameIndexes.has(name)) {
				this.#nameIndexes.set(name, index);
			}
		}
	}

	get names(): string[] {
		return this.#names;
	}

	encodeSourceScopes(rootScopes: OriginalScope[] | null, sourceIndex: number): string | null {
		if (!rootScopes || rootScopes.length === 0) {
			return null;
		}
		const items: string[] = [];
		// position and index accumulators are reset per source, not per root scope tree
		const state: SourceScopesState = {
			kindIndex: 0,
			nameIndex: 0,
			positionState: new PositionState(),
			scopeIndex: 0,
			sourceIndex,
			variableIndex: 0
		};
		for (const rootScope of rootScopes) {
			this.#addOriginalScope(rootScope, items, state);
		}
		return items.join(',');
	}

	encodeRanges(ranges: GeneratedRange[]): string[] {
		if (ranges.length === 0) {
			return [];
		}
		const items: string[] = [];
		const state: RangesState = {
			definitionScopeIndex: 0,
			definitionSourceIndex: 0,
			positionState: new PositionState()
		};
		for (const range of ranges) {
			this.#addGeneratedRange(range, items, state);
		}
		return [items.join(',')];
	}

	#addOriginalScope(scope: OriginalScope, items: string[], state: SourceScopesState): void {
		if (this.#definitionPositions.has(scope)) {
			throw new Error(
				'Cannot encode source scope trees that contain the same scope more than once.'
			);
		}
		this.#definitionPositions.set(scope, {
			scopeIndex: state.scopeIndex,
			sourceIndex: state.sourceIndex
		});
		state.scopeIndex += 1;
		items.push(this.#encodeOriginalScopeStart(scope, state));
		if (scope.variables.length > 0) {
			items.push(this.#encodeOriginalScopeVariables(scope.variables, state));
		}
		for (const child of scope.children) {
			this.#addOriginalScope(child, items, state);
		}
		items.push(
			ITEM_ORIGINAL_SCOPE_END +
				encodeOriginalScopePosition(state.positionState.advanceTo(scope.end))
		);
	}

	#encodeOriginalScopeStart(scope: OriginalScope, state: SourceScopesState): string {
		let flags = 0;
		if (scope.name !== undefined) {
			flags |= ORIGINAL_SCOPE_FLAG_HAS_NAME;
		}
		if (scope.kind !== undefined) {
			flags |= ORIGINAL_SCOPE_FLAG_HAS_KIND;
		}
		if (scope.isStackFrame) {
			flags |= ORIGINAL_SCOPE_FLAG_IS_STACK_FRAME;
		}
		let encoded =
			ITEM_ORIGINAL_SCOPE_START +
			encodeUnsigned(flags) +
			encodeOriginalScopePosition(state.positionState.advanceTo(scope.start));
		if (scope.name !== undefined) {
			const nameIndex = this.#resolveName(scope.name);
			encoded += encodeSigned(nameIndex - state.nameIndex);
			state.nameIndex = nameIndex;
		}
		if (scope.kind !== undefined) {
			const kindIndex = this.#resolveName(scope.kind);
			encoded += encodeSigned(kindIndex - state.kindIndex);
			state.kindIndex = kindIndex;
		}
		return encoded;
	}

	#encodeOriginalScopeVariables(variables: string[], state: SourceScopesState): string {
		let encoded = ITEM_ORIGINAL_SCOPE_VARIABLES;
		for (const variable of variables) {
			const variableIndex = this.#resolveName(variable);
			encoded += encodeSigned(variableIndex - state.variableIndex);
			state.variableIndex = variableIndex;
		}
		return encoded;
	}

	#addGeneratedRange(range: GeneratedRange, items: string[], state: RangesState): void {
		this.#validateBindings(range);
		items.push(this.#encodeGeneratedRangeStart(range, state));
		if (range.bindings && range.bindings.length > 0) {
			items.push(this.#encodeGeneratedRangeBindings(range.bindings));
		}
		for (const child of range.children) {
			this.#addGeneratedRange(child, items, state);
		}
		items.push(
			ITEM_GENERATED_RANGE_END +
				encodeGeneratedRangePosition(state.positionState.advanceTo(range.end))
		);
	}

	#encodeGeneratedRangeStart(range: GeneratedRange, state: RangesState): string {
		const increments = state.positionState.advanceTo(range.start);
		const stackFrameType = range.stackFrameType ?? 'none';
		let flags = 0;
		if (increments.lineIncrement !== 0) {
			flags |= GENERATED_RANGE_FLAG_HAS_LINE;
		}
		if (range.definition) {
			flags |= GENERATED_RANGE_FLAG_HAS_DEFINITION;
		}
		if (stackFrameType === 'original' || stackFrameType === 'hidden') {
			flags |= GENERATED_RANGE_FLAG_IS_STACK_FRAME;
		}
		if (stackFrameType === 'hidden') {
			flags |= GENERATED_RANGE_FLAG_IS_HIDDEN;
		}
		let encoded =
			ITEM_GENERATED_RANGE_START + encodeUnsigned(flags) + encodeGeneratedRangePosition(increments);
		if (range.definition) {
			encoded += this.#encodeRangeDefinition(range.definition, state);
		}
		return encoded;
	}

	#encodeRangeDefinition(definition: OriginalScope, state: RangesState): string {
		const definitionPosition = this.#definitionPositions.get(definition);
		if (!definitionPosition) {
			throw new Error(
				'Cannot encode a generated range whose definition is not part of any source scope tree.'
			);
		}
		const { scopeIndex, sourceIndex } = definitionPosition;
		const sourceIndexOffset = sourceIndex - state.definitionSourceIndex;
		state.definitionSourceIndex = sourceIndex;
		const encodedScopeIndex =
			sourceIndexOffset === 0
				? encodeSigned(scopeIndex - state.definitionScopeIndex)
				: encodeUnsigned(scopeIndex);
		state.definitionScopeIndex = scopeIndex;
		return encodeSigned(sourceIndexOffset) + encodedScopeIndex;
	}

	#validateBindings(range: GeneratedRange): void {
		const bindingsCount = range.bindings?.length ?? 0;
		const variablesCount = range.definition?.variables.length ?? 0;
		if (bindingsCount !== variablesCount) {
			throw new Error(
				`Cannot encode bindings for a generated range: ${bindingsCount} bindings vs. ${variablesCount} declared variables.`
			);
		}
	}

	#encodeGeneratedRangeBindings(bindings: (string | null)[]): string {
		let encoded = ITEM_GENERATED_RANGE_BINDINGS;
		for (const binding of bindings) {
			encoded += encodeUnsigned(binding === null ? 0 : this.#resolveName(binding) + 1);
		}
		return encoded;
	}

	#resolveName(name: string): number {
		let index = this.#nameIndexes.get(name);
		if (index === undefined) {
			index = this.#names.length;
			this.#names.push(name);
			this.#nameIndexes.set(name, index);
		}
		return index;
	}
}
