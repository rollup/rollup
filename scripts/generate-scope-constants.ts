import { writeFile } from 'node:fs/promises';
import { SCOPE_NODE_FIELDS, SCOPE_TYPES } from './ast-types.ts';
import { WORD_SIZE } from './buffer-layout.ts';
import {
	generateNotEditFilesComment,
	lintRustFile,
	lintTsFile,
	toScreamingSnakeCase
} from './helpers.ts';

const notEditFilesComment = generateNotEditFilesComment(import.meta.url);

const targetRustFile = new URL(
	'../rust/parse_ast/src/convert_ast/converter/scope_constants.rs',
	import.meta.url
);
const targetTsFile = new URL('../src/utils/scopeConstants.ts', import.meta.url);

// Both sides derive their offsets from the same field order defined in
// SCOPE_NODE_FIELDS. Rust uses byte offsets; JS uses u32 indices.
const fields = SCOPE_NODE_FIELDS.map((field, index) => ({
	constantName: `SCOPE_${toScreamingSnakeCase(field.name)}_OFFSET`,
	index
}));

// The scope kinds are the wire values of the `kind` field, which Rust's
// `ScopeType` enum derives from these constants.
const rustScopeTypes = SCOPE_TYPES.map((scopeType, index) => ({
	constantName: `SCOPE_TYPE_${toScreamingSnakeCase(scopeType)}`,
	index
}));

const tsScopeKinds = SCOPE_TYPES.map(scopeType => `'${scopeType.toLowerCase()}'`).join(', ');

const rustConstants = `${notEditFilesComment}
${fields.map(f => `pub const ${f.constantName}: usize = ${f.index * WORD_SIZE};`).join('\n')}
${rustScopeTypes.map(t => `pub const ${t.constantName}: u32 = ${t.index};`).join('\n')}
`;

const tsConstants = `${notEditFilesComment}
${fields.map(f => `export const ${f.constantName} = ${f.index};`).join('\n')}
export const SCOPE_KINDS = [${tsScopeKinds}] as const;
`;

await Promise.all([
	writeFile(targetRustFile, rustConstants).then(() => lintRustFile(targetRustFile)),
	writeFile(targetTsFile, tsConstants).then(() => lintTsFile(targetTsFile))
]);
