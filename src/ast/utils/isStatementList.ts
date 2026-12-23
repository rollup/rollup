import type * as nodes from '../nodes/node-unions';
import * as NodeType from '../nodes/NodeType';

/** Whether the node contains a list of statements, so that any of them can be removed. */
export function isStatementList({ type }: nodes.AstNode): boolean {
	return (
		type === NodeType.Program ||
		type === NodeType.BlockStatement ||
		type === NodeType.StaticBlock ||
		type === NodeType.SwitchCase
	);
}
