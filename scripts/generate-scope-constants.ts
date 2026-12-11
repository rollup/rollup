import { writeFile } from 'node:fs/promises';
import {
	AST_NODES,
	type AstNodeName,
	astNodeNamesWithFieldOrder,
	SCOPE_CREATING_NODES,
	SCOPE_KINDS,
	SCOPE_NODE_FIELDS,
	type ScopeCreatingNodeDescription,
	type ScopeCreatingNodeName
} from './ast-types.ts';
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

// A node that reuses the fields of another node has no field offsets of its
// own, so its enclosing scope children refer to the offsets of that node.
const getFieldOffsetConstantName = (nodeName: AstNodeName, fieldName: string): string =>
	`${toScreamingSnakeCase(
		AST_NODES[nodeName].hasSameFieldsAs ?? nodeName
	)}_${toScreamingSnakeCase(fieldName)}_OFFSET`;

const getNodeFields = (nodeName: AstNodeName) =>
	astNodeNamesWithFieldOrder.find(({ name }) => name === nodeName)?.fields || [];

const getScopeChildFieldType = (nodeName: AstNodeName, fieldName: string): 'Node' | 'NodeList' => {
	const field = getNodeFields(nodeName).find(({ name }) => name === fieldName);
	if (!field || (field.type !== 'Node' && field.type !== 'NodeList')) {
		throw new Error(`${nodeName}.${fieldName} is not a child node field`);
	}
	return field.type;
};

const scopeNodes = (Object.keys(SCOPE_CREATING_NODES) as ScopeCreatingNodeName[]).map(nodeName => {
	const {
		enclosingScopeChildren = [],
		isVarScope: isVariableScope = false,
		kind
	}: ScopeCreatingNodeDescription = SCOPE_CREATING_NODES[nodeName];
	return {
		constantName: `${toScreamingSnakeCase(nodeName)}_SCOPE`,
		enclosingScopeChildren: enclosingScopeChildren.map(fieldName => ({
			fieldName,
			fieldType: getScopeChildFieldType(nodeName, fieldName),
			offsetConstantName: getFieldOffsetConstantName(nodeName, fieldName)
		})),
		isVariableScope,
		kind,
		nodeName,
		scopeOffsetConstantName: getFieldOffsetConstantName(nodeName, 'scopeOffset')
	};
});

const usedOffsetConstantNames = [
	...new Set(
		scopeNodes.flatMap(({ enclosingScopeChildren, scopeOffsetConstantName }) => [
			scopeOffsetConstantName,
			...enclosingScopeChildren.map(({ offsetConstantName }) => offsetConstantName)
		])
	)
].sort();

const rustConstants = `${notEditFilesComment}
use super::ast_constants::{${usedOffsetConstantNames.join(', ')}};

${fields.map(f => `pub const ${f.constantName}: usize = ${f.index * WORD_SIZE};`).join('\n')}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u32)]
pub(crate) enum ScopeKind {
${SCOPE_KINDS.map((kind, index) => `  ${kind} = ${index},`).join('\n')}
}

/// A field of a node that is evaluated in the enclosing scope, identified by
/// its byte offset from the node's end field.
#[derive(Clone, Copy, Debug)]
pub(crate) enum ScopeChildField {
  Node(usize),
  NodeList(usize),
}

pub(crate) struct ScopeNode {
  pub(crate) enclosing_scope_children: &'static [ScopeChildField],
  pub(crate) kind: ScopeKind,
  pub(crate) scope_reference_offset: usize,
  pub(crate) var_scope: bool,
}

${scopeNodes
	.map(
		({ constantName, enclosingScopeChildren, isVariableScope, kind, scopeOffsetConstantName }) =>
			`pub(crate) const ${constantName}: ScopeNode = ScopeNode {
  enclosing_scope_children: &[${enclosingScopeChildren
		.map(
			({ fieldType, offsetConstantName }) => `ScopeChildField::${fieldType}(${offsetConstantName})`
		)
		.join(', ')}],
  kind: ScopeKind::${kind},
  scope_reference_offset: ${scopeOffsetConstantName},
  var_scope: ${isVariableScope},
};`
	)
	.join('\n\n')}
`;

const tsConstants = `${notEditFilesComment}
${fields.map(f => `export const ${f.constantName} = ${f.index};`).join('\n')}
export const SCOPE_KINDS = [${SCOPE_KINDS.map(kind => `'${kind.toLowerCase()}'`).join(', ')}] as const;

export const SCOPE_KIND_BY_NODE_TYPE: Partial<Record<string, (typeof SCOPE_KINDS)[number]>> = {
${scopeNodes.map(({ kind, nodeName }) => `\t${nodeName}: '${kind.toLowerCase()}',`).join('\n')}
};

export const ENCLOSING_SCOPE_CHILD_KEYS: Partial<Record<string, readonly string[]>> = {
${scopeNodes
	.filter(({ enclosingScopeChildren }) => enclosingScopeChildren.length > 0)
	.map(
		({ enclosingScopeChildren, nodeName }) =>
			`\t${nodeName}: [${enclosingScopeChildren.map(({ fieldName }) => `'${fieldName}'`).join(', ')}],`
	)
	.join('\n')}
};
`;

await Promise.all([
	writeFile(targetRustFile, rustConstants).then(() => lintRustFile(targetRustFile)),
	writeFile(targetTsFile, tsConstants).then(() => lintTsFile(targetTsFile))
]);
