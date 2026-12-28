import type { AstContext, default as Module } from '../../Module';
import { EMPTY_ARRAY } from '../../utils/blank';
import type { DeoptimizableEntity } from '../DeoptimizableEntity';
import type { HasEffectsContext, InclusionContext } from '../ExecutionContext';
import type { NodeInteraction, NodeInteractionCalled } from '../NodeInteractions';
import {
	INTERACTION_ACCESSED,
	INTERACTION_ASSIGNED,
	INTERACTION_CALLED
} from '../NodeInteractions';
import type ArrowFunctionExpression from '../nodes/ArrowFunctionExpression';
import type ExportDefaultDeclaration from '../nodes/ExportDefaultDeclaration';
import type FunctionExpression from '../nodes/FunctionExpression';
import type Identifier from '../nodes/Identifier';
import type * as nodes from '../nodes/node-unions';
import * as NodeType from '../nodes/NodeType';
import {
	deoptimizeInteraction,
	type ExpressionEntity,
	includeInteraction,
	type LiteralValueOrUnknown,
	UNKNOWN_EXPRESSION,
	UNKNOWN_RETURN_EXPRESSION,
	UnknownValue
} from '../nodes/shared/Expression';
import type FunctionBase from '../nodes/shared/FunctionBase';
import type IdentifierBase from '../nodes/shared/IdentifierBase';
import type { VariableKind } from '../nodes/shared/VariableKinds';
import { isArrowFunctionExpressionNode, isFunctionExpressionNode } from '../utils/identifyNode';
import { limitConcatenatedPathDepth, MAX_PATH_DEPTH } from '../utils/limitPathLength';
import type { IncludedPathTracker } from '../utils/PathTracker';
import {
	type EntityPathTracker,
	IncludedFullPathTracker,
	type ObjectPath,
	UNKNOWN_PATH,
	UnknownKey
} from '../utils/PathTracker';
import type { ReturnCompositionState } from '../utils/returnComposition';
import Variable from './Variable';

const tdzVariableKinds = new Set<VariableKind>([
	'class',
	'const',
	'let',
	'var',
	'using',
	'await using'
]);

export default class LocalVariable extends Variable {
	calledFromTryStatement = false;

	readonly declarations: (Identifier | ExportDefaultDeclaration)[];
	readonly module: Module;

	protected additionalInitializers: ExpressionEntity[] | null = null;
	// A possibly incomplete list of functions assigned to this variable; only used
	// to retain call arguments of assigned try-catch helpers, never for value queries
	private assignedFunctions: (ArrowFunctionExpression | FunctionExpression)[] | null = null;
	// Caching and deoptimization:
	// We track deoptimization when we do not return something unknown
	protected deoptimizationTracker: EntityPathTracker;
	protected includedPathTracker: IncludedPathTracker = new IncludedFullPathTracker();
	protected propertiesDeoptimized = false;
	private expressionsToBeDeoptimized: DeoptimizableEntity[] = [];

	constructor(
		name: string,
		declarator: Identifier | ExportDefaultDeclaration | null,
		public init: ExpressionEntity,
		/** if this is non-empty, the actual init is this path of this.init */
		protected initPath: ObjectPath,
		context: AstContext,
		readonly kind: VariableKind
	) {
		super(name);
		this.declarations = declarator ? [declarator] : [];
		this.deoptimizationTracker = context.deoptimizationTracker;
		this.module = context.module;
	}

	addDeclaration(identifier: Identifier, init: ExpressionEntity): void {
		this.declarations.push(identifier);
		this.markInitializersForDeoptimization().push(init);
	}

	markPropertiesDeoptimized(): void {
		if (this.propertiesDeoptimized) return;
		this.propertiesDeoptimized = true;
		this.init.deoptimizePath(limitConcatenatedPathDepth(this.initPath, UNKNOWN_PATH));
	}

	consolidateInitializers(): void {
		if (this.additionalInitializers) {
			for (const initializer of this.additionalInitializers) {
				initializer.deoptimizePath(UNKNOWN_PATH);
			}
		}
	}

	deoptimizeArgumentsOnInteractionAtPath(
		interaction: NodeInteraction,
		path: ObjectPath,
		recursionTracker: EntityPathTracker
	): void {
		if (
			this.isReassigned ||
			(this.propertiesDeoptimized && path.length > 0) ||
			path.length + this.initPath.length > MAX_PATH_DEPTH
		) {
			deoptimizeInteraction(interaction);
			return;
		}
		recursionTracker.withTrackedEntityAtPath(
			path,
			this.init,
			() => {
				this.init.deoptimizeArgumentsOnInteractionAtPath(
					interaction,
					[...this.initPath, ...path],
					recursionTracker
				);
			},
			undefined
		);
	}

	deoptimizePath(path: ObjectPath): void {
		if (
			this.isReassigned ||
			this.deoptimizationTracker.trackEntityAtPathAndGetIfTracked(path, this)
		) {
			return;
		}
		if (path.length === 0) {
			this.markReassigned();
			const expressionsToBeDeoptimized = this.expressionsToBeDeoptimized;
			this.expressionsToBeDeoptimized = EMPTY_ARRAY as unknown as DeoptimizableEntity[];
			for (const expression of expressionsToBeDeoptimized) {
				expression.deoptimizeCache();
			}
			this.init.deoptimizePath([...this.initPath, UnknownKey]);
		} else {
			this.init.deoptimizePath(limitConcatenatedPathDepth(this.initPath, path));
		}
	}

	getKnownFunctionAtPath(
		path: ObjectPath,
		recursionTracker: EntityPathTracker,
		origin: DeoptimizableEntity
	): FunctionBase | null {
		if (
			this.isReassigned ||
			(this.propertiesDeoptimized && path.length > 0) ||
			path.length + this.initPath.length > MAX_PATH_DEPTH
		) {
			return null;
		}
		return recursionTracker.withTrackedEntityAtPath(
			path,
			this.init,
			() => {
				this.expressionsToBeDeoptimized.push(origin);
				return this.init.getKnownFunctionAtPath(
					[...this.initPath, ...path],
					recursionTracker,
					origin
				);
			},
			null
		);
	}

	getLiteralValueAtPath(
		path: ObjectPath,
		recursionTracker: EntityPathTracker,
		origin: DeoptimizableEntity
	): LiteralValueOrUnknown {
		if (
			this.isReassigned ||
			(this.propertiesDeoptimized && path.length > 0) ||
			path.length + this.initPath.length > MAX_PATH_DEPTH
		) {
			return UnknownValue;
		}
		return recursionTracker.withTrackedEntityAtPath(
			path,
			this.init,
			() => {
				this.expressionsToBeDeoptimized.push(origin);
				return this.init.getLiteralValueAtPath(
					[...this.initPath, ...path],
					recursionTracker,
					origin
				);
			},
			UnknownValue
		);
	}

	getReturnExpressionWhenCalledAtPath(
		path: ObjectPath,
		interaction: NodeInteractionCalled,
		recursionTracker: EntityPathTracker,
		origin: DeoptimizableEntity,
		compositionState: ReturnCompositionState
	): [expression: ExpressionEntity, isPure: boolean] {
		if (
			this.isReassigned ||
			(this.propertiesDeoptimized && path.length > 0) ||
			path.length + this.initPath.length > MAX_PATH_DEPTH
		) {
			return UNKNOWN_RETURN_EXPRESSION;
		}
		return recursionTracker.withTrackedEntityAtPath(
			path,
			this.init,
			() => {
				this.expressionsToBeDeoptimized.push(origin);
				return this.init.getReturnExpressionWhenCalledAtPath(
					[...this.initPath, ...path],
					interaction,
					recursionTracker,
					origin,
					compositionState
				);
			},
			UNKNOWN_RETURN_EXPRESSION
		);
	}

	hasEffectsOnInteractionAtPath(
		path: ObjectPath,
		interaction: NodeInteraction,
		context: HasEffectsContext
	): boolean {
		if (
			path.length + this.initPath.length > MAX_PATH_DEPTH ||
			(this.propertiesDeoptimized && path.length > 0)
		) {
			return true;
		}
		switch (interaction.type) {
			case INTERACTION_ACCESSED: {
				if (this.isReassigned) return true;
				return (
					!context.accessed.trackEntityAtPathAndGetIfTracked(path, this) &&
					this.init.hasEffectsOnInteractionAtPath([...this.initPath, ...path], interaction, context)
				);
			}
			case INTERACTION_ASSIGNED: {
				if (this.included) return true;
				if (path.length === 0) return false;
				// if (this.isReassigned || this.init.included) return true;
				if (this.isReassigned) return true;
				return (
					!context.assigned.trackEntityAtPathAndGetIfTracked(path, this) &&
					this.init.hasEffectsOnInteractionAtPath([...this.initPath, ...path], interaction, context)
				);
			}
			case INTERACTION_CALLED: {
				if (this.isReassigned) return true;
				return (
					!(
						interaction.withNew ? context.instantiated : context.called
					).trackEntityAtPathAndGetIfTracked(path, interaction.args, this) &&
					this.init.hasEffectsOnInteractionAtPath([...this.initPath, ...path], interaction, context)
				);
			}
		}
	}

	isPossibleTDZ(identifier: IdentifierBase): boolean {
		if (!tdzVariableKinds.has(this.kind)) return false;
		const { context } = identifier.scope;
		if (this.module !== context.module) {
			return this.module.execIndex >= context.module.firstExecIndexInCycle;
		}
		// We ignore modules that did not receive a treeshaking pass yet as that
		// causes many false positives during binding to determine aliases.
		if (!this.module.hasTreeShakingPassStarted) return false;
		const declarations = this.declarations;
		if (
			declarations.length === 1 &&
			identifier.start < declarations[0].start &&
			closestParentFunctionOrProgram(identifier) === closestParentFunctionOrProgram(declarations[0])
		) {
			// a variable accessed before its declaration
			// in the same function or at top level of module
			return true;
		}
		return !this.initReached;
	}

	includePath(path: ObjectPath, context: InclusionContext): void {
		if (!this.includedPathTracker.includePathAndGetIfIncluded(path)) {
			this.module.scope.context.requestTreeshakingPass();
			if (!this.included) {
				// This will reduce the number of tree-shaking passes by eagerly
				// including inits. By pushing this here instead of directly including
				// we avoid deep call stacks.
				this.module.scope.context.newlyIncludedVariableInits.add(this.init);
			}
			super.includePath(path, context);
			for (const declaration of this.declarations) {
				if (!declaration.included) declaration.includeNode(context);
				let node: nodes.AstNode = declaration.parent;
				while (!node.included) {
					// We do not want to properly include parents in case they are part of a dead branch
					// in which case .include() might pull in more dead code
					node.includeNode(context);
					if (node.type === NodeType.Program) break;
					node = node.parent;
				}
			}
			// We need to make sure we include the correct path of the init
			if (path.length > 0) {
				this.init.includePath(limitConcatenatedPathDepth(this.initPath, path), context);
				this.additionalInitializers?.forEach(initializer =>
					initializer.includePath(UNKNOWN_PATH, context)
				);
			}
		}
	}

	includeCallArgumentsWhenCalledAtPath(
		path: ObjectPath,
		interaction: NodeInteractionCalled,
		context: InclusionContext
	): void {
		if (this.isReassigned) {
			// The value may still be one of the assigned functions, whose try-catch
			// helpers need their call arguments retained
			includeInteraction(interaction, context);
			if (path.length === 0) {
				this.includeCallArgumentsOfAssignedTryCatchHelpers(interaction, context);
			}
			return;
		}
		if (
			context.includedCallArguments.has(this.init) ||
			path.length + this.initPath.length > MAX_PATH_DEPTH
		) {
			includeInteraction(interaction, context);
			return;
		}
		context.includedCallArguments.add(this.init);
		this.init.includeCallArgumentsWhenCalledAtPath(
			[...this.initPath, ...path],
			interaction,
			context
		);
		context.includedCallArguments.delete(this.init);
	}

	private includeCallArgumentsOfAssignedTryCatchHelpers(
		interaction: NodeInteractionCalled,
		context: InclusionContext
	): void {
		if (this.initPath.length === 0) {
			this.includeCallArgumentsOfTryCatchHelper(this.init, interaction, context);
		}
		for (const assignedFunction of this.assignedFunctions ?? EMPTY_ARRAY) {
			this.includeCallArgumentsOfTryCatchHelper(assignedFunction, interaction, context);
		}
	}

	private includeCallArgumentsOfTryCatchHelper(
		value: ExpressionEntity,
		interaction: NodeInteractionCalled,
		context: InclusionContext
	): void {
		if (isArrowFunctionExpressionNode(value) || isFunctionExpressionNode(value)) {
			if (value.scope.hasParameterCalledFromTryStatement()) {
				value.scope.includeCallArguments(interaction, context);
			}
		}
	}

	addReassignedValue(value: ExpressionEntity): void {
		if (isArrowFunctionExpressionNode(value) || isFunctionExpressionNode(value)) {
			(this.assignedFunctions ??= []).push(value);
		}
	}

	markCalledFromTryStatement(): void {
		this.calledFromTryStatement = true;
	}

	markInitializersForDeoptimization(): ExpressionEntity[] {
		if (this.additionalInitializers === null) {
			this.additionalInitializers = [this.init];
			this.init = UNKNOWN_EXPRESSION;
			this.markReassigned();
		}
		return this.additionalInitializers;
	}
}

function closestParentFunctionOrProgram(node: any): any {
	while (node && !/^Program|Function/.test(node.type)) {
		node = node.parent;
	}
	// one of: ArrowFunctionExpression, FunctionDeclaration, FunctionExpression or Program
	return node;
}
