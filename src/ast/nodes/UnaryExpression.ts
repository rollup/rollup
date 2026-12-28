import type MagicString from 'magic-string';
import type { ast } from '../../rollup/types';
import type { RenderOptions } from '../../utils/renderHelpers';
import UNASSIGNED from '../../utils/unassigned';
import type { DeoptimizableEntity } from '../DeoptimizableEntity';
import type { HasEffectsContext, InclusionContext } from '../ExecutionContext';
import type { NodeInteraction } from '../NodeInteractions';
import { INTERACTION_ACCESSED, NODE_INTERACTION_UNKNOWN_ASSIGNMENT } from '../NodeInteractions';
import {
	EMPTY_PATH,
	type EntityPathTracker,
	type ObjectPath,
	SHARED_RECURSION_TRACKER
} from '../utils/PathTracker';
import { getRenderedLiteralValue } from '../utils/renderLiteralValue';
import Identifier from './Identifier';
import type { LiteralValue } from './Literal';
import MemberExpression from './MemberExpression';
import type * as nodes from './node-unions';
import type * as NodeType from './NodeType';
import { Flag, isFlagSet, setFlag } from './shared/BitFlags';
import type { InclusionOptions } from './shared/Expression';
import {
	type LiteralValueOrUnknown,
	UnknownBigIntValue,
	UnknownFalsyValue,
	UnknownTruthyValue,
	UnknownValue
} from './shared/Expression';
import type { IncludeChildren } from './shared/Node';
import { NodeBase, onlyIncludeSelf } from './shared/Node';
import type Super from './Super';

const unaryOperators: Record<
	ast.UnaryExpression['operator'],
	(value: LiteralValue) => LiteralValueOrUnknown
> = {
	'!': value => !value,
	'+': value => +(value as NonNullable<LiteralValue>),
	'-': value => -(value as NonNullable<LiteralValue>),
	delete: () => UnknownValue,
	typeof: value => typeof value,
	void: () => undefined,
	'~': value => ~(value as NonNullable<LiteralValue>)
};

export default class UnaryExpression extends NodeBase {
	declare parent: nodes.UnaryExpressionParent;
	declare argument: nodes.Expression;
	declare operator: ast.UnaryExpression['operator'];
	declare type: NodeType.tUnaryExpression;
	renderedLiteralValue: string | typeof UnknownValue | typeof UNASSIGNED = UNASSIGNED;

	get prefix(): boolean {
		return isFlagSet(this.flags, Flag.prefix);
	}
	set prefix(value: boolean) {
		this.flags = setFlag(this.flags, Flag.prefix, value);
	}

	bind(): void {
		super.bind();
		if (this.operator === 'delete' && this.argument instanceof MemberExpression) {
			let object: nodes.Expression | Super = this.argument;
			while (object instanceof MemberExpression) {
				object = object.object;
			}
			if (object instanceof Identifier && object.variable) {
				this.scope.markVariableMutation(object.variable);
			}
		}
	}

	deoptimizeCache(): void {
		this.renderedLiteralValue = UnknownValue;
	}

	getLiteralValueAtPath(
		path: ObjectPath,
		recursionTracker: EntityPathTracker,
		origin: DeoptimizableEntity
	): LiteralValueOrUnknown {
		if (path.length > 0) return UnknownValue;
		const argumentValue = this.argument.getLiteralValueAtPath(EMPTY_PATH, recursionTracker, origin);
		if (typeof argumentValue === 'symbol') {
			if (this.operator === 'void') return undefined;
			if (this.operator === '!') {
				if (argumentValue === UnknownFalsyValue) return true;
				if (argumentValue === UnknownTruthyValue) return false;
			}
			return UnknownValue;
		}

		return unaryOperators[this.operator](argumentValue);
	}

	hasEffects(context: HasEffectsContext): boolean {
		if (!this.deoptimized) this.applyDeoptimizations();
		if (this.operator === 'typeof' && this.argument instanceof Identifier) return false;
		return (
			this.argument.hasEffects(context) ||
			// converting a BigInt to a number throws
			(this.operator === '+' &&
				this.argument.getLiteralValueAtPath(EMPTY_PATH, SHARED_RECURSION_TRACKER, this) ===
					UnknownBigIntValue) ||
			(this.operator === 'delete' &&
				this.argument.hasEffectsOnInteractionAtPath(
					EMPTY_PATH,
					NODE_INTERACTION_UNKNOWN_ASSIGNMENT,
					context
				))
		);
	}

	hasEffectsOnInteractionAtPath(path: ObjectPath, { type }: NodeInteraction): boolean {
		return type !== INTERACTION_ACCESSED || path.length > (this.operator === 'void' ? 0 : 1);
	}

	applyDeoptimizations() {
		this.deoptimized = true;
		if (this.operator === 'delete') {
			this.argument.deoptimizePath(EMPTY_PATH);
			this.scope.context.requestTreeshakingPass();
		}
	}

	getRenderedLiteralValue(includeChildrenRecursively: IncludeChildren) {
		if (this.renderedLiteralValue !== UNASSIGNED) return this.renderedLiteralValue;
		return (this.renderedLiteralValue = includeChildrenRecursively
			? UnknownValue
			: getRenderedLiteralValue(
					this.getLiteralValueAtPath(EMPTY_PATH, SHARED_RECURSION_TRACKER, this)
				));
	}

	include(
		context: InclusionContext,
		includeChildrenRecursively: IncludeChildren,
		_options?: InclusionOptions
	): void {
		if (!this.deoptimized) this.applyDeoptimizations();
		this.included = true;
		// Check if the argument is an identifier that should be preserved as a reference for readability
		const shouldPreserveArgument =
			this.argument instanceof Identifier && this.argument.variable?.included;
		if (
			typeof this.getRenderedLiteralValue(includeChildrenRecursively) === 'symbol' ||
			this.argument.shouldBeIncluded(context) ||
			shouldPreserveArgument
		) {
			this.argument.include(context, includeChildrenRecursively);
			this.renderedLiteralValue = UnknownValue;
		}
	}

	render(code: MagicString, options: RenderOptions) {
		if (typeof this.renderedLiteralValue === 'symbol') {
			this.argument.render(code, options, {
				isCalleeOfRenderedParent: this.operator === 'delete' || this.operator === 'typeof'
			});
		} else {
			let value = this.renderedLiteralValue;
			if (!CHARACTERS_THAT_DO_NOT_REQUIRE_SPACE.test(code.original[this.start - 1])) {
				value = ` ${value}`;
			}
			code.overwrite(this.start, this.end, value);
		}
	}
}

const CHARACTERS_THAT_DO_NOT_REQUIRE_SPACE = /[\s([=%&*+./<>^|,?:;]/;

UnaryExpression.prototype.includeNode = onlyIncludeSelf;
