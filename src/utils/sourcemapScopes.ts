import type { ScopeDescription, ScopeVariable } from './scopeDescriptions';

// https://tc39.es/ecma426/branch/proposal-scopes/#scopes-structure
export interface Position {
	column: number;
	line: number;
}

export type StackFrameType = 'hidden' | 'none' | 'original';

export interface GeneratedRange {
	bindings?: (string | null)[];
	children: GeneratedRange[];
	definition?: ScopeDescription;
	end: Position;
	stackFrameType?: StackFrameType;
	start: Position;
}

export interface ScopesInfo {
	names: readonly string[];
	ranges: GeneratedRange[];
	scopes: (ScopeDescription[] | null)[];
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

const decodeUnsignedValues = (encoded: string): number[] => {
	const values: number[] = [];
	let accumulated = 0;
	let shift = 0;
	for (const character of encoded) {
		const digit = BASE64_ALPHABET.indexOf(character);
		if (digit === -1) {
			throw new Error(`Cannot decode the value "${character}" from a base64 VLQ.`);
		}
		accumulated += (digit & 31) * 2 ** shift;
		shift += 5;
		if (digit < 32) {
			if (!Number.isSafeInteger(accumulated)) {
				throw new Error(
					`Cannot decode the base64 VLQ value ${accumulated} beyond the safe integer range.`
				);
			}
			values.push(accumulated);
			accumulated = 0;
			shift = 0;
		}
	}
	if (shift > 0) {
		throw new Error('Cannot decode an incomplete base64 VLQ.');
	}
	return values;
};

const decodeSigned = (value: number): number => (value % 2 === 1 ? -(value - 1) / 2 : value / 2);

interface PositionIncrements {
	columnIncrement: number;
	lineIncrement: number;
}

const formatPosition = ({ column, line }: Position): string => `${line + 1}:${column}`;

class PositionState {
	column = 0;
	line = 0;

	advanceBy({ columnIncrement, lineIncrement }: PositionIncrements): Position {
		this.line += lineIncrement;
		this.column = lineIncrement === 0 ? this.column + columnIncrement : columnIncrement;
		return { column: this.column, line: this.line };
	}

	advanceTo(position: Position): PositionIncrements {
		if (position.line < 0 || position.column < 0) {
			throw new Error(`Cannot encode the negative position ${formatPosition(position)}.`);
		}
		const lineIncrement = position.line - this.line;
		const columnIncrement = lineIncrement === 0 ? position.column - this.column : position.column;
		if (lineIncrement < 0 || columnIncrement < 0) {
			throw new Error(
				`Cannot encode out-of-order positions: ${formatPosition(position)} is before ${formatPosition({ column: this.column, line: this.line })}.`
			);
		}
		const increments = { columnIncrement, lineIncrement };
		this.advanceBy(increments);
		return increments;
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
	#definitionPositions = new Map<ScopeDescription, { scopeIndex: number; sourceIndex: number }>();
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

	encodeSourceScopes(rootScopes: ScopeDescription[] | null, sourceIndex: number): string | null {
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

	#addOriginalScope(scope: ScopeDescription, items: string[], state: SourceScopesState): void {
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

	#encodeOriginalScopeStart(scope: ScopeDescription, state: SourceScopesState): string {
		let flags = 0;
		if (scope.name !== null) {
			flags |= ORIGINAL_SCOPE_FLAG_HAS_NAME;
		}
		if (scope.kind !== null) {
			flags |= ORIGINAL_SCOPE_FLAG_HAS_KIND;
		}
		if (scope.isStackFrame) {
			flags |= ORIGINAL_SCOPE_FLAG_IS_STACK_FRAME;
		}
		let encoded =
			ITEM_ORIGINAL_SCOPE_START +
			encodeUnsigned(flags) +
			encodeOriginalScopePosition(state.positionState.advanceTo(scope.start));
		if (scope.name !== null) {
			const nameIndex = this.#resolveName(scope.name);
			encoded += encodeSigned(nameIndex - state.nameIndex);
			state.nameIndex = nameIndex;
		}
		if (scope.kind !== null) {
			const kindIndex = this.#resolveName(scope.kind);
			encoded += encodeSigned(kindIndex - state.kindIndex);
			state.kindIndex = kindIndex;
		}
		return encoded;
	}

	#encodeOriginalScopeVariables(variables: ScopeVariable[], state: SourceScopesState): string {
		let encoded = ITEM_ORIGINAL_SCOPE_VARIABLES;
		for (const { name } of variables) {
			const variableIndex = this.#resolveName(name);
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

	#encodeRangeDefinition(definition: ScopeDescription, state: RangesState): string {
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

const INCOMPLETE_POSITION_ERROR = 'Cannot decode original scopes: a position is incomplete.';

export const decodeOriginalScopes = (
	encoded: string,
	names: readonly string[]
): ScopeDescription[] => {
	const rootScopes: ScopeDescription[] = [];
	const openScopes: ScopeDescription[] = [];
	const positionState = new PositionState();
	let kindIndex = 0;
	let nameIndex = 0;
	let values: number[] = [];
	let valueIndex = 0;
	let variableIndex = 0;

	const resolveName = (index: number): string => {
		const name = names[index];
		if (typeof name !== 'string') {
			throw new Error(
				`Cannot decode original scopes: the name index ${index} does not refer to a name.`
			);
		}
		return name;
	};

	const takeValue = (errorMessage: string): number => {
		if (valueIndex === values.length) {
			throw new Error(errorMessage);
		}
		return values[valueIndex++];
	};

	const decodeIndexDelta = (): number =>
		decodeSigned(takeValue('Cannot decode original scopes: an index is missing.'));

	const decodePosition = (): Position => {
		const lineIncrement = takeValue(INCOMPLETE_POSITION_ERROR);
		const columnIncrement = takeValue(INCOMPLETE_POSITION_ERROR);
		const position = positionState.advanceBy({ columnIncrement, lineIncrement });
		if (!Number.isSafeInteger(position.line) || !Number.isSafeInteger(position.column)) {
			throw new Error(
				'Cannot decode original scopes: a position is beyond the safe integer range.'
			);
		}
		return position;
	};

	for (const item of encoded.split(',')) {
		const tag = item[0];
		// Items that are not part of the proposal, e.g. vendor extensions, do not
		// describe scopes that we can decode.
		if (
			tag !== ITEM_ORIGINAL_SCOPE_START &&
			tag !== ITEM_ORIGINAL_SCOPE_END &&
			tag !== ITEM_ORIGINAL_SCOPE_VARIABLES
		) {
			continue;
		}
		values = decodeUnsignedValues(item.slice(1));
		valueIndex = 0;
		switch (tag) {
			case ITEM_ORIGINAL_SCOPE_START: {
				const flags = takeValue('Cannot decode original scopes: a scope start without flags.');
				const start = decodePosition();
				const scope: ScopeDescription = {
					children: [],
					end: start,
					isStackFrame: (flags & ORIGINAL_SCOPE_FLAG_IS_STACK_FRAME) !== 0,
					kind: null,
					name: null,
					start,
					variables: []
				};
				if (flags & ORIGINAL_SCOPE_FLAG_HAS_NAME) {
					nameIndex += decodeIndexDelta();
					scope.name = resolveName(nameIndex);
				}
				if (flags & ORIGINAL_SCOPE_FLAG_HAS_KIND) {
					kindIndex += decodeIndexDelta();
					scope.kind = resolveName(kindIndex);
				}
				const parent = openScopes[openScopes.length - 1];
				(parent ? parent.children : rootScopes).push(scope);
				openScopes.push(scope);
				break;
			}
			case ITEM_ORIGINAL_SCOPE_END: {
				const scope = openScopes.pop();
				if (!scope) {
					throw new Error('Cannot decode original scopes: a scope end without a scope start.');
				}
				scope.end = decodePosition();
				break;
			}
			case ITEM_ORIGINAL_SCOPE_VARIABLES: {
				const scope = openScopes[openScopes.length - 1];
				if (!scope) {
					throw new Error('Cannot decode original scopes: variables without a scope.');
				}
				scope.variables = values.map(value => {
					variableIndex += decodeSigned(value);
					return { name: resolveName(variableIndex), variable: null };
				});
				break;
			}
		}
	}
	if (openScopes.length > 0) {
		throw new Error('Cannot decode original scopes: a scope is not closed.');
	}
	return rootScopes;
};

export const tryDecodeOriginalScopes = (
	encoded: string,
	names: readonly string[]
): ScopeDescription[] | null => {
	try {
		return decodeOriginalScopes(encoded, names);
	} catch {
		// Scopes that cannot be decoded do not describe their source.
		return null;
	}
};
