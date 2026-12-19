import type ArrowFunctionExpression from '../nodes/ArrowFunctionExpression';
import type FunctionExpression from '../nodes/FunctionExpression';
import type Identifier from '../nodes/Identifier';
import * as NodeType from '../nodes/NodeType';
import { NodeBase } from '../nodes/shared/Node';

export function isArrowFunctionExpressionNode(node: unknown): node is ArrowFunctionExpression {
	return node instanceof NodeBase && node.type === NodeType.ArrowFunctionExpression;
}

export function isFunctionExpressionNode(node: unknown): node is FunctionExpression {
	return node instanceof NodeBase && node.type === NodeType.FunctionExpression;
}

export function isIdentifierNode(node: unknown): node is Identifier {
	return node instanceof NodeBase && node.type === NodeType.Identifier;
}
