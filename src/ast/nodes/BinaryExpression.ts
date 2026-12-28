import type MagicString from 'magic-string';
import type { ast } from '../../rollup/types';
import { BLANK } from '../../utils/blank';
import {
	findFirstOccurrenceOutsideComment,
	type NodeRenderOptions,
	type RenderOptions
} from '../../utils/renderHelpers';
import type { DeoptimizableEntity } from '../DeoptimizableEntity';
import type { HasEffectsContext, InclusionContext } from '../ExecutionContext';
import type { NodeInteraction } from '../NodeInteractions';
import { INTERACTION_ACCESSED } from '../NodeInteractions';
import {
	EMPTY_PATH,
	type EntityPathTracker,
	INSTANCEOF_PATH,
	type ObjectPath,
	SHARED_RECURSION_TRACKER,
	UNKNOWN_PATH
} from '../utils/PathTracker';
import { getRenderedLiteralValue } from '../utils/renderLiteralValue';
import ExternalVariable from '../variables/ExternalVariable';
import LocalVariable from '../variables/LocalVariable';
import NamespaceVariable from '../variables/NamespaceVariable';
import SyntheticNamedExportVariable from '../variables/SyntheticNamedExportVariable';
import ExpressionStatement from './ExpressionStatement';
import Identifier from './Identifier';
import Literal, { type LiteralValue } from './Literal';
import type * as nodes from './node-unions';
import * as NodeType from './NodeType';
import {
	type InclusionOptions,
	type LiteralValueOrUnknown,
	UnknownBigIntValue,
	UnknownValue
} from './shared/Expression';
import { doNotDeoptimize, type IncludeChildren, NodeBase } from './shared/Node';

const binaryOperators: Record<
	ast.BinaryExpression['operator'],
	(left: LiteralValue, right: LiteralValue) => LiteralValueOrUnknown
> = {
	'!=': (left, right) => left != right,
	'!==': (left, right) => left !== right,
	'%': (left: any, right: any) => left % right,
	'&': (left: any, right: any) => left & right,
	'*': (left: any, right: any) => left * right,
	// At the moment, "**" will be transpiled to Math.pow
	'**': (left: any, right: any) => left ** right,
	'+': (left: any, right: any) => left + right,
	'-': (left: any, right: any) => left - right,
	'/': (left: any, right: any) => left / right,
	'<': (left, right) => left! < right!,
	'<<': (left: any, right: any) => left << right,
	'<=': (left, right) => left! <= right!,
	'==': (left, right) => left == right,
	'===': (left, right) => left === right,
	'>': (left, right) => left! > right!,
	'>=': (left, right) => left! >= right!,
	'>>': (left: any, right: any) => left >> right,
	'>>>': (left: any, right: any) => left >>> right,
	'^': (left: any, right: any) => left ^ right,
	in: () => UnknownValue,
	instanceof: () => UnknownValue,
	'|': (left: any, right: any) => left | right
};

// arithmetic and bitwise operators
const numericOperators: Record<ast.BinaryExpression['operator'], boolean> = {
	'!=': false,
	'!==': false,
	'%': true,
	'&': true,
	'*': true,
	'**': true,
	'+': true,
	'-': true,
	'/': true,
	'<': false,
	'<<': true,
	'<=': false,
	'==': false,
	'===': false,
	'>': false,
	'>=': false,
	'>>': true,
	'>>>': true,
	'^': true,
	in: false,
	instanceof: false,
	'|': true
};

const UNASSIGNED = Symbol('Unassigned');

export default class BinaryExpression extends NodeBase implements DeoptimizableEntity {
	declare parent: nodes.BinaryExpressionParent;
	declare left: nodes.Expression;
	declare operator: ast.BinaryExpression['operator'];
	declare right: nodes.Expression;
	declare type: NodeType.tBinaryExpression;
	renderedLiteralValue: string | typeof UnknownValue | typeof UNASSIGNED = UNASSIGNED;

	deoptimizeCache(): void {
		this.renderedLiteralValue = UnknownValue;
	}

	getLiteralValueAtPath(
		path: ObjectPath,
		recursionTracker: EntityPathTracker,
		origin: DeoptimizableEntity
	): LiteralValueOrUnknown {
		if (path.length > 0) return UnknownValue;
		const leftValue = this.left.getLiteralValueAtPath(EMPTY_PATH, recursionTracker, origin);
		if (typeof leftValue === 'symbol') return UnknownValue;

		// Optimize `'export' in namespace`
		if (
			this.operator === 'in' &&
			'variable' in this.right &&
			this.right.variable instanceof NamespaceVariable
		) {
			const [variable] = this.right.variable.context.traceExport(String(leftValue));
			if (variable instanceof ExternalVariable) return UnknownValue;
			if (variable instanceof SyntheticNamedExportVariable) return UnknownValue;
			return !!variable;
		}

		const rightValue = this.right.getLiteralValueAtPath(EMPTY_PATH, recursionTracker, origin);
		if (typeof rightValue === 'symbol') return UnknownValue;

		return binaryOperators[this.operator](leftValue, rightValue);
	}

	getRenderedLiteralValue() {
		// Only optimize `'export' in ns`
		if (!(
			this.operator === 'in' &&
			'variable' in this.right &&
			this.right.variable instanceof NamespaceVariable
		)) {
			return UnknownValue;
		}

		if (this.renderedLiteralValue !== UNASSIGNED) return this.renderedLiteralValue;
		return (this.renderedLiteralValue = getRenderedLiteralValue(
			this.getLiteralValueAtPath(EMPTY_PATH, SHARED_RECURSION_TRACKER, this)
		));
	}

	hasEffects(context: HasEffectsContext): boolean {
		// support some implicit type coercion runtime errors
		if (
			this.operator === '+' &&
			this.parent instanceof ExpressionStatement &&
			this.left.getLiteralValueAtPath(EMPTY_PATH, SHARED_RECURSION_TRACKER, this) === ''
		) {
			return true;
		}
		return this.throwsOnBigIntOperands() || super.hasEffects(context);
	}

	private throwsOnBigIntOperands(): boolean {
		const { left, operator, right } = this;
		if (!numericOperators[operator]) return false;

		const leftLiteral = getOperandLiteral(left);
		const rightLiteral = getOperandLiteral(right);
		if (
			!leftLiteral ||
			!rightLiteral ||
			(typeof leftLiteral.value !== 'bigint' && typeof rightLiteral.value !== 'bigint')
		) {
			return false;
		}

		const leftValue =
			left === leftLiteral
				? leftLiteral.value
				: left.getLiteralValueAtPath(EMPTY_PATH, SHARED_RECURSION_TRACKER, this);
		const rightValue =
			right === rightLiteral
				? rightLiteral.value
				: right.getLiteralValueAtPath(EMPTY_PATH, SHARED_RECURSION_TRACKER, this);
		const leftIsBigInt = typeof leftValue === 'bigint' || leftValue === UnknownBigIntValue;
		const rightIsBigInt = typeof rightValue === 'bigint' || rightValue === UnknownBigIntValue;
		if (leftIsBigInt === rightIsBigInt) {
			// BigInts have no unsigned right shift and reject a zero divisor
			return (
				leftIsBigInt &&
				(operator === '>>>' || ((operator === '/' || operator === '%') && rightValue === 0n))
			);
		}
		const otherValue = leftIsBigInt ? rightValue : leftValue;
		if (typeof otherValue === 'symbol') return false;
		const isConcatenation =
			operator === '+' && (typeof otherValue === 'string' || otherValue instanceof RegExp);
		return !isConcatenation;
	}

	hasEffectsOnInteractionAtPath(path: ObjectPath, { type }: NodeInteraction): boolean {
		return type !== INTERACTION_ACCESSED || path.length > 1;
	}

	include(
		context: InclusionContext,
		includeChildrenRecursively: IncludeChildren,
		options?: InclusionOptions
	) {
		if (!this.included) this.includeNode(context);
		if (typeof this.getRenderedLiteralValue() === 'symbol') {
			this.left.include(context, includeChildrenRecursively, options);
			this.right.include(context, includeChildrenRecursively, options);

			// `instanceof` will attempt to call RHS's `Symbol.hasInstance` if it exists.
			if (this.operator === 'instanceof') this.right.includePath(INSTANCEOF_PATH, context);
		}
	}

	includeNode(context: InclusionContext) {
		this.included = true;
		if (this.operator === 'in' && typeof this.getRenderedLiteralValue() === 'symbol') {
			this.right.includePath(UNKNOWN_PATH, context);
		}
	}

	removeAnnotations(code: MagicString) {
		this.left.removeAnnotations(code);
	}

	render(
		code: MagicString,
		options: RenderOptions,
		{ renderedSurroundingElement }: NodeRenderOptions = BLANK
	): void {
		const renderedLiteralValue = this.getRenderedLiteralValue();
		if (typeof renderedLiteralValue !== 'symbol') {
			code.overwrite(this.start, this.end, renderedLiteralValue);
		} else {
			this.left.render(code, options, { renderedSurroundingElement });
			this.right.render(code, options);
			if (this.operator === 'in' && needsForInitParentheses(this, code.original)) {
				code.prependRight(this.start, '(');
				code.appendLeft(this.end, ')');
			}
		}
	}
}

function getOperandLiteral(operand: nodes.Expression): Literal | null {
	if (operand instanceof Literal) return operand;
	// Only look through literal initializers to avoid re-evaluating expression trees.
	if (operand instanceof Identifier && operand.variable instanceof LocalVariable) {
		const { init } = operand.variable;
		if (init instanceof Literal) return init;
	}
	return null;
}

BinaryExpression.prototype.applyDeoptimizations = doNotDeoptimize;

// An unparenthesized "in" is not allowed in the initializer of a "for" loop except in the
// consequent of a conditional expression, which may be simplified
function needsForInitParentheses(node: BinaryExpression, code: string): boolean {
	let isUnwrappedConsequent = false;
	let child: nodes.AstNode = node;
	let parent: nodes.AstNode = node.parent;
	while (true) {
		switch (parent.type) {
			case NodeType.ConditionalExpression: {
				if (child === parent.consequent) {
					if (parent.test.included) {
						return false;
					}
					const questionPosition = findFirstOccurrenceOutsideComment(code, '?', parent.test.end);
					const parenthesisPosition = findFirstOccurrenceOutsideComment(
						code,
						'(',
						questionPosition
					);
					if (parenthesisPosition !== -1 && parenthesisPosition < child.start) {
						return false;
					}
					isUnwrappedConsequent = true;
				}
				break;
			}
			case NodeType.ArrowFunctionExpression:
			case NodeType.AssignmentExpression:
			case NodeType.BinaryExpression:
			case NodeType.LogicalExpression:
			case NodeType.SequenceExpression:
			case NodeType.VariableDeclaration:
			case NodeType.VariableDeclarator:
			case NodeType.YieldExpression: {
				break;
			}
			case NodeType.ForStatement: {
				return isUnwrappedConsequent && child === parent.init;
			}
			default: {
				return false;
			}
		}
		child = parent;
		parent = parent.parent as nodes.AstNode;
	}
}
