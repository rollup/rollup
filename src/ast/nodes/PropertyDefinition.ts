import type { NormalizedTreeshakingOptions } from '../../rollup/types';
import type { DeoptimizableEntity } from '../DeoptimizableEntity';
import type { HasEffectsContext, InclusionContext } from '../ExecutionContext';
import type { NodeInteraction, NodeInteractionCalled } from '../NodeInteractions';
import { checkEffectForNodes } from '../utils/checkEffectForNodes';
import { computedKeyHasConversionSideEffects } from '../utils/computedKeySideEffects';
import type { EntityPathTracker, ObjectPath } from '../utils/PathTracker';
import { UNKNOWN_PATH } from '../utils/PathTracker';
import type Decorator from './Decorator';
import type * as nodes from './node-unions';
import type * as NodeType from './NodeType';
import type PrivateIdentifier from './PrivateIdentifier';
import { Flag, isFlagSet, setFlag } from './shared/BitFlags';
import {
	type ExpressionEntity,
	type LiteralValueOrUnknown,
	UNKNOWN_RETURN_EXPRESSION,
	UnknownValue
} from './shared/Expression';
import { NodeBase } from './shared/Node';

export default class PropertyDefinition extends NodeBase {
	declare parent: nodes.PropertyDefinitionParent;
	declare key: nodes.Expression | PrivateIdentifier;
	declare static: boolean;
	declare type: NodeType.tPropertyDefinition;
	declare value: nodes.Expression | null;
	declare decorators: Decorator[];

	get computed(): boolean {
		return isFlagSet(this.flags, Flag.computed);
	}
	set computed(value: boolean) {
		this.flags = setFlag(this.flags, Flag.computed, value);
	}

	deoptimizeArgumentsOnInteractionAtPath(
		interaction: NodeInteraction,
		path: ObjectPath,
		recursionTracker: EntityPathTracker
	): void {
		this.value?.deoptimizeArgumentsOnInteractionAtPath(interaction, path, recursionTracker);
	}

	deoptimizePath(path: ObjectPath): void {
		this.value?.deoptimizePath(path);
	}

	getLiteralValueAtPath(
		path: ObjectPath,
		recursionTracker: EntityPathTracker,
		origin: DeoptimizableEntity
	): LiteralValueOrUnknown {
		if (this.value) {
			return this.value.getLiteralValueAtPath(path, recursionTracker, origin);
		}
		if (path.length > 0 || this.decorators.length > 0) {
			return UnknownValue;
		}
		return undefined;
	}

	getReturnExpressionWhenCalledAtPath(
		path: ObjectPath,
		interaction: NodeInteractionCalled,
		recursionTracker: EntityPathTracker,
		origin: DeoptimizableEntity
	): [expression: ExpressionEntity, isPure: boolean] {
		return this.value
			? this.value.getReturnExpressionWhenCalledAtPath(path, interaction, recursionTracker, origin)
			: UNKNOWN_RETURN_EXPRESSION;
	}

	applyDeoptimizations(): void {
		this.deoptimized = true;
		if (this.computed) {
			this.key.deoptimizePath(UNKNOWN_PATH);
		}
		this.scope.context.requestTreeshakingPass();
	}

	hasEffects(context: HasEffectsContext): boolean {
		if (!this.deoptimized) this.applyDeoptimizations();
		return (
			this.key.hasEffects(context) ||
			(this.computed &&
				computedKeyHasConversionSideEffects(
					this.key,
					(this.scope.context.options.treeshake as NormalizedTreeshakingOptions)
						.propertyReadSideEffects
				)) ||
			(this.static && !!this.value?.hasEffects(context)) ||
			checkEffectForNodes(this.decorators, context)
		);
	}

	hasEffectsOnInteractionAtPath(
		path: ObjectPath,
		interaction: NodeInteraction,
		context: HasEffectsContext
	): boolean {
		return !this.value || this.value.hasEffectsOnInteractionAtPath(path, interaction, context);
	}

	includeNode(context: InclusionContext) {
		this.included = true;
		if (!this.deoptimized) this.applyDeoptimizations();
		if (this.computed) {
			this.key.includePath(UNKNOWN_PATH, context);
		}
		this.value?.includePath(UNKNOWN_PATH, context);
		for (const decorator of this.decorators) {
			decorator.includePath(UNKNOWN_PATH, context);
		}
	}
}
