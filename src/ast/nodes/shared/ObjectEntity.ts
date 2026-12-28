import type { DeoptimizableEntity } from '../../DeoptimizableEntity';
import type { HasEffectsContext, InclusionContext } from '../../ExecutionContext';
import type { NodeInteraction, NodeInteractionCalled } from '../../NodeInteractions';
import { INTERACTION_ACCESSED, INTERACTION_CALLED } from '../../NodeInteractions';
import type {
	ConcreteKey,
	EntityPathTracker,
	ObjectPath,
	ObjectPathKey
} from '../../utils/PathTracker';
import {
	isAnyWellKnown,
	isConcreteKey,
	TREE_SHAKEABLE_SYMBOLS,
	UNKNOWN_INTEGER_PATH,
	UNKNOWN_PATH,
	UnknownInteger,
	UnknownKey,
	UnknownNonAccessorKey,
	UnknownWellKnown
} from '../../utils/PathTracker';
import type { ReturnCompositionState } from '../../utils/returnComposition';
import { Flag, isFlagSet, setFlag } from './BitFlags';
import type { LiteralValueOrUnknown } from './Expression';
import {
	deoptimizeInteraction,
	ExpressionEntity,
	includeInteraction,
	UNKNOWN_EXPRESSION,
	UNKNOWN_RETURN_EXPRESSION,
	UnknownValue
} from './Expression';
import type FunctionBase from './FunctionBase';
import type { IncludeChildren } from './Node';

export interface ObjectProperty {
	key: ObjectPathKey;
	kind: 'init' | 'set' | 'get';
	property: ExpressionEntity;
}

export type PropertyMap = Map<ConcreteKey, ExpressionEntity[]>;
const INTEGER_REG_EXP = /^\d+$/;

export class ObjectEntity extends ExpressionEntity {
	private get hasLostTrack(): boolean {
		return isFlagSet(this.flags, Flag.hasLostTrack);
	}
	private set hasLostTrack(value: boolean) {
		this.flags = setFlag(this.flags, Flag.hasLostTrack, value);
	}

	private get hasUnknownDeoptimizedInteger(): boolean {
		return isFlagSet(this.flags, Flag.hasUnknownDeoptimizedInteger);
	}
	private set hasUnknownDeoptimizedInteger(value: boolean) {
		this.flags = setFlag(this.flags, Flag.hasUnknownDeoptimizedInteger, value);
	}

	private get hasUnknownDeoptimizedProperty(): boolean {
		return isFlagSet(this.flags, Flag.hasUnknownDeoptimizedProperty);
	}
	private set hasUnknownDeoptimizedProperty(value: boolean) {
		this.flags = setFlag(this.flags, Flag.hasUnknownDeoptimizedProperty, value);
	}

	private readonly additionalExpressionsToBeDeoptimized = new Set<ExpressionEntity>();
	private readonly allProperties: ExpressionEntity[] = [];
	private readonly alwaysIncludedProperties = new Set<ExpressionEntity>();
	private readonly deoptimizedPaths = new Map<ConcreteKey, boolean>();
	private readonly expressionsToBeDeoptimizedByKey = new Map<ConcreteKey, DeoptimizableEntity[]>();
	private readonly gettersByKey: PropertyMap = new Map();

	private readonly propertiesAndGettersByKey: PropertyMap = new Map();
	private readonly propertiesAndSettersByKey: PropertyMap = new Map();
	private readonly settersByKey: PropertyMap = new Map();
	private readonly unknownIntegerProps: ExpressionEntity[] = [];
	private readonly unmatchableGetters: ExpressionEntity[] = [];
	private readonly unmatchablePropertiesAndGetters: ExpressionEntity[] = [];
	private readonly unmatchablePropertiesAndSetters: ExpressionEntity[] = [];
	private readonly unmatchableSetters: ExpressionEntity[] = [];

	// If a PropertyMap is used, this will be taken as propertiesAndGettersByKey
	// and we assume there are no setters or getters
	constructor(
		properties: ObjectProperty[] | PropertyMap,
		private prototypeExpression: ExpressionEntity | null,
		private immutable = false
	) {
		super();
		if (Array.isArray(properties)) {
			this.buildPropertyMaps(properties);
		} else {
			this.propertiesAndGettersByKey = this.propertiesAndSettersByKey = properties;
			for (const propertiesForKey of properties.values()) {
				this.allProperties.push(...propertiesForKey);
			}
		}
	}

	deoptimizeAllProperties(noAccessors?: boolean): void {
		const hadLostTrack = this.hasLostTrack;
		const isDeoptimized = hadLostTrack || this.hasUnknownDeoptimizedProperty;
		if (noAccessors) {
			this.hasUnknownDeoptimizedProperty = true;
		} else {
			this.hasLostTrack = true;
			if (!hadLostTrack) {
				// Unknown code can reach the prototype via Object.getPrototypeOf. This
				// also runs if a deoptimization without accessors happened before.
				this.prototypeExpression?.deoptimizePath(UNKNOWN_PATH);
			}
		}
		if (isDeoptimized) {
			return;
		}
		for (const properties of [
			...this.propertiesAndGettersByKey.values(),
			...this.settersByKey.values()
		]) {
			for (const property of properties) {
				property.deoptimizePath(UNKNOWN_PATH);
			}
		}
		if (noAccessors) {
			// While the prototype itself cannot be mutated, each property can
			this.prototypeExpression?.deoptimizePath([UnknownKey, UnknownKey]);
		}
		this.deoptimizeCachedEntities();
	}

	deoptimizeArgumentsOnInteractionAtPath(
		interaction: NodeInteraction,
		path: ObjectPath,
		recursionTracker: EntityPathTracker
	): void {
		const [key, ...subPath] = path;
		const { args, type } = interaction;

		if (
			this.hasLostTrack ||
			// single paths that are deoptimized will not become getters or setters
			((type === INTERACTION_CALLED || path.length > 1) &&
				(this.hasUnknownDeoptimizedProperty ||
					(isConcreteKey(key) && this.deoptimizedPaths.get(key))))
		) {
			deoptimizeInteraction(interaction);
			return;
		}

		const [propertiesForExactMatchByKey, relevantPropertiesByKey, relevantUnmatchableProperties] =
			type === INTERACTION_CALLED || path.length > 1
				? [
						this.propertiesAndGettersByKey,
						this.propertiesAndGettersByKey,
						this.unmatchablePropertiesAndGetters
					]
				: type === INTERACTION_ACCESSED
					? [this.propertiesAndGettersByKey, this.gettersByKey, this.unmatchableGetters]
					: [this.propertiesAndSettersByKey, this.settersByKey, this.unmatchableSetters];

		if (isConcreteKey(key)) {
			if (propertiesForExactMatchByKey.get(key)) {
				const properties = relevantPropertiesByKey.get(key);
				if (properties) {
					for (const property of properties) {
						property.deoptimizeArgumentsOnInteractionAtPath(interaction, subPath, recursionTracker);
					}
				}
				if (!this.immutable) {
					for (const argument of args) {
						if (argument) {
							this.additionalExpressionsToBeDeoptimized.add(argument);
						}
					}
				}
				return;
			}
			for (const property of relevantUnmatchableProperties) {
				property.deoptimizeArgumentsOnInteractionAtPath(interaction, subPath, recursionTracker);
			}
			if (typeof key === 'string' && INTEGER_REG_EXP.test(key)) {
				for (const property of this.unknownIntegerProps) {
					property.deoptimizeArgumentsOnInteractionAtPath(interaction, subPath, recursionTracker);
				}
			}
		} else {
			for (const properties of [
				...relevantPropertiesByKey.values(),
				relevantUnmatchableProperties
			]) {
				for (const property of properties) {
					property.deoptimizeArgumentsOnInteractionAtPath(interaction, subPath, recursionTracker);
				}
			}
			for (const property of this.unknownIntegerProps) {
				property.deoptimizeArgumentsOnInteractionAtPath(interaction, subPath, recursionTracker);
			}
		}
		if (!this.immutable) {
			for (const argument of args) {
				if (argument) {
					this.additionalExpressionsToBeDeoptimized.add(argument);
				}
			}
		}
		this.prototypeExpression?.deoptimizeArgumentsOnInteractionAtPath(
			interaction,
			path,
			recursionTracker
		);
	}

	deoptimizeIntegerProperties(): void {
		if (
			this.hasLostTrack ||
			this.hasUnknownDeoptimizedProperty ||
			this.hasUnknownDeoptimizedInteger
		) {
			return;
		}
		this.hasUnknownDeoptimizedInteger = true;
		// Omits symbol keys but that's unimportant here
		for (const [key, propertiesAndGetters] of this.propertiesAndGettersByKey.entries()) {
			if (typeof key === 'string' && INTEGER_REG_EXP.test(key)) {
				for (const property of propertiesAndGetters) {
					property.deoptimizePath(UNKNOWN_PATH);
				}
			}
		}
		this.deoptimizeCachedIntegerEntities();
	}

	// Assumption: If only a specific path is deoptimized, no accessors are created
	deoptimizePath(path: ObjectPath): void {
		if (this.hasLostTrack || this.immutable) {
			return;
		}
		const key = path[0];
		if (path.length === 1) {
			if (key === UnknownInteger) {
				return this.deoptimizeIntegerProperties();
			} else if (!isConcreteKey(key)) {
				return this.deoptimizeAllProperties(key === UnknownNonAccessorKey);
			}
			if (!this.deoptimizedPaths.get(key)) {
				this.deoptimizedPaths.set(key, true);

				// we only deoptimizeCache exact matches as in all other cases,
				// we do not return a literal value or return expression
				const expressionsToBeDeoptimized = this.expressionsToBeDeoptimizedByKey.get(key);
				if (expressionsToBeDeoptimized) {
					for (const expression of expressionsToBeDeoptimized) {
						expression.deoptimizeCache();
					}
				}
			}
		}

		const subPath = path.length === 1 ? UNKNOWN_PATH : path.slice(1);
		for (const property of isConcreteKey(key)
			? [
					...(this.propertiesAndGettersByKey.get(key) || this.unmatchablePropertiesAndGetters),
					...(this.settersByKey.get(key) || this.unmatchableSetters)
				]
			: this.allProperties) {
			property.deoptimizePath(subPath);
		}
		this.prototypeExpression?.deoptimizePath(path.length === 1 ? [path[0], UnknownKey] : path);
	}

	getKnownFunctionAtPath(
		path: ObjectPath,
		recursionTracker: EntityPathTracker,
		origin: DeoptimizableEntity
	): FunctionBase | null {
		const key = path[0];
		// Setters can shadow data properties or inherited methods without appearing in the getter map.
		if (!isConcreteKey(key) || this.settersByKey.has(key) || this.unmatchableSetters.length > 0) {
			return null;
		}
		const expressionAtPath = this.getMemberExpressionAndTrackDeopt(key, origin);
		return expressionAtPath
			? expressionAtPath.getKnownFunctionAtPath(path.slice(1), recursionTracker, origin)
			: this.prototypeExpression?.getKnownFunctionAtPath(path, recursionTracker, origin) || null;
	}

	getLiteralValueAtPath(
		path: ObjectPath,
		recursionTracker: EntityPathTracker,
		origin: DeoptimizableEntity
	): LiteralValueOrUnknown {
		if (path.length === 0) {
			// This should actually be "UnknownTruthyValue". However, this currently
			// causes an issue with TypeScript enums in files with moduleSideEffects:
			// false because we cannot properly track whether a "var" has been
			// initialized. This should be reverted once we can properly track this.
			// ALSO needs to be updated once this is resolved:
			// - literals-from-return-expressions-branches/main.js
			// return UnknownTruthyValue;
			return UnknownValue;
		}
		const key = path[0];
		const expressionAtPath = this.getMemberExpressionAndTrackDeopt(key, origin);
		if (expressionAtPath) {
			return expressionAtPath.getLiteralValueAtPath(path.slice(1), recursionTracker, origin);
		}
		if (isConcreteKey(key) && this.settersByKey.has(key)) {
			return path.length === 1 ? undefined : UnknownValue;
		}
		if (this.unmatchableSetters.length > 0) return UnknownValue;
		if (this.prototypeExpression) {
			return this.prototypeExpression.getLiteralValueAtPath(path, recursionTracker, origin);
		}
		if (path.length === 1) {
			return undefined;
		}
		return UnknownValue;
	}

	getReturnExpressionWhenCalledAtPath(
		path: ObjectPath,
		interaction: NodeInteractionCalled,
		recursionTracker: EntityPathTracker,
		origin: DeoptimizableEntity,
		compositionState: ReturnCompositionState
	): [expression: ExpressionEntity, isPure: boolean] {
		if (path.length === 0) {
			return UNKNOWN_RETURN_EXPRESSION;
		}
		const [key, ...subPath] = path;
		const expressionAtPath = this.getMemberExpressionAndTrackDeopt(key, origin);
		if (expressionAtPath) {
			return expressionAtPath.getReturnExpressionWhenCalledAtPath(
				subPath,
				interaction,
				recursionTracker,
				origin,
				compositionState
			);
		}
		if ((isConcreteKey(key) && this.settersByKey.has(key)) || this.unmatchableSetters.length > 0) {
			return UNKNOWN_RETURN_EXPRESSION;
		}
		if (this.prototypeExpression) {
			return this.prototypeExpression.getReturnExpressionWhenCalledAtPath(
				path,
				interaction,
				recursionTracker,
				origin,
				compositionState
			);
		}
		return UNKNOWN_RETURN_EXPRESSION;
	}

	hasEffectsOnInteractionAtPath(
		path: ObjectPath,
		interaction: NodeInteraction,
		context: HasEffectsContext
	): boolean {
		const [key, ...subPath] = path;
		if (subPath.length > 0 || interaction.type === INTERACTION_CALLED) {
			const expressionAtPath = this.getMemberExpression(key);
			if (expressionAtPath) {
				return expressionAtPath.hasEffectsOnInteractionAtPath(subPath, interaction, context);
			}
			if (
				(isConcreteKey(key) && this.settersByKey.has(key)) ||
				this.unmatchableSetters.length > 0
			) {
				return true;
			}
			if (this.prototypeExpression) {
				return this.prototypeExpression.hasEffectsOnInteractionAtPath(path, interaction, context);
			}
			return true;
		}
		if (key === UnknownNonAccessorKey) return false;
		if (this.hasLostTrack) return true;
		const [propertiesAndAccessorsByKey, accessorsByKey, unmatchableAccessors] =
			interaction.type === INTERACTION_ACCESSED
				? [this.propertiesAndGettersByKey, this.gettersByKey, this.unmatchableGetters]
				: [this.propertiesAndSettersByKey, this.settersByKey, this.unmatchableSetters];
		if (isConcreteKey(key)) {
			if (propertiesAndAccessorsByKey.get(key)) {
				const accessors = accessorsByKey.get(key);
				if (accessors) {
					for (const accessor of accessors) {
						if (accessor.hasEffectsOnInteractionAtPath(subPath, interaction, context)) return true;
					}
				}
				return false;
			}
			for (const accessor of unmatchableAccessors) {
				if (accessor.hasEffectsOnInteractionAtPath(subPath, interaction, context)) {
					return true;
				}
			}
		} else {
			for (const accessors of [...accessorsByKey.values(), unmatchableAccessors]) {
				for (const accessor of accessors) {
					if (accessor.hasEffectsOnInteractionAtPath(subPath, interaction, context)) return true;
				}
			}
		}
		if (this.prototypeExpression) {
			return this.prototypeExpression.hasEffectsOnInteractionAtPath(path, interaction, context);
		}
		return false;
	}

	include(context: InclusionContext, includeChildrenRecursively: IncludeChildren) {
		this.included = true;
		for (const property of this.allProperties) {
			if (
				includeChildrenRecursively ||
				property.shouldBeIncluded(context) ||
				this.alwaysIncludedProperties.has(property)
			) {
				property.include(context, includeChildrenRecursively);
			}
		}
		this.prototypeExpression?.include(context, includeChildrenRecursively);
	}

	includePath(path: ObjectPath, context: InclusionContext) {
		this.included = true;
		for (const property of this.alwaysIncludedProperties) {
			property.includePath(UNKNOWN_PATH, context);
		}

		if (path.length === 0) return;
		const [key, ...subPath] = path;
		const [includedMembers, includedPath] = isConcreteKey(key)
			? [
					new Set([
						...(this.propertiesAndGettersByKey.get(key) || this.unmatchablePropertiesAndGetters),
						...(this.propertiesAndSettersByKey.get(key) || this.unmatchablePropertiesAndSetters)
					]),
					subPath
				]
			: [this.allProperties, UNKNOWN_PATH];
		for (const property of includedMembers) {
			property.includePath(includedPath, context);
		}
		this.prototypeExpression?.includePath(path, context);
	}

	includeCallArgumentsWhenCalledAtPath(
		path: ObjectPath,
		interaction: NodeInteractionCalled,
		context: InclusionContext
	): void {
		// Mirrors deoptimizeArgumentsOnInteractionAtPath, falling back to
		// including all arguments when the exact property cannot be tracked
		const [key, ...subPath] = path;
		if (
			this.hasLostTrack ||
			this.hasUnknownDeoptimizedProperty ||
			!isConcreteKey(key) ||
			this.deoptimizedPaths.get(key) ||
			(typeof key === 'string' && INTEGER_REG_EXP.test(key) && this.hasUnknownDeoptimizedInteger)
		) {
			includeInteraction(interaction, context);
			return;
		}
		const properties = this.propertiesAndGettersByKey.get(key);
		if (properties !== undefined) {
			// This mirrors the "this" argument inclusion of includeInteraction
			interaction.args[0]?.includePath(UNKNOWN_PATH, context);
			for (const property of properties) {
				property.includeCallArgumentsWhenCalledAtPath(subPath, interaction, context);
			}
			return;
		}
		if (
			this.unmatchablePropertiesAndGetters.length > 0 ||
			(typeof key === 'string' &&
				INTEGER_REG_EXP.test(key) &&
				this.unknownIntegerProps.length > 0) ||
			!this.prototypeExpression
		) {
			includeInteraction(interaction, context);
			return;
		}
		this.prototypeExpression.includeCallArgumentsWhenCalledAtPath(path, interaction, context);
	}

	private buildPropertyMaps(properties: readonly ObjectProperty[]): void {
		const {
			allProperties,
			alwaysIncludedProperties,
			propertiesAndGettersByKey,
			propertiesAndSettersByKey,
			settersByKey,
			gettersByKey,
			unknownIntegerProps,
			unmatchablePropertiesAndGetters,
			unmatchablePropertiesAndSetters,
			unmatchableGetters,
			unmatchableSetters
		} = this;
		for (let index = properties.length - 1; index >= 0; index--) {
			const { key, kind, property } = properties[index];
			allProperties.push(property);
			if (isAnyWellKnown(key) && !TREE_SHAKEABLE_SYMBOLS.has(key)) {
				// Never treeshake well-known symbols (unless Rollup can optimize them)
				// They are most likely called implicitly by language semantics, don't get rid of them
				alwaysIncludedProperties.add(property);
				if (key === UnknownWellKnown) {
					this.deoptimizedPaths.set('undefined', true);
				}
			}

			if (isConcreteKey(key)) {
				if (kind === 'set') {
					if (!propertiesAndSettersByKey.has(key)) {
						propertiesAndSettersByKey.set(key, [property, ...unmatchablePropertiesAndSetters]);
						settersByKey.set(key, [property, ...unmatchableSetters]);
					}
				} else if (kind === 'get') {
					if (!propertiesAndGettersByKey.has(key)) {
						propertiesAndGettersByKey.set(key, [property, ...unmatchablePropertiesAndGetters]);
						gettersByKey.set(key, [property, ...unmatchableGetters]);
					}
				} else {
					if (!propertiesAndSettersByKey.has(key)) {
						propertiesAndSettersByKey.set(key, [property, ...unmatchablePropertiesAndSetters]);
					}
					if (!propertiesAndGettersByKey.has(key)) {
						propertiesAndGettersByKey.set(key, [property, ...unmatchablePropertiesAndGetters]);
					}
				}
			} else {
				if (key === UnknownInteger) {
					unknownIntegerProps.push(property);
					continue;
				}
				if (kind === 'set') unmatchableSetters.push(property);
				if (kind === 'get') unmatchableGetters.push(property);
				if (kind !== 'get') unmatchablePropertiesAndSetters.push(property);
				if (kind !== 'set') unmatchablePropertiesAndGetters.push(property);
			}
		}
	}

	private deoptimizeCachedEntities() {
		for (const expressionsToBeDeoptimized of this.expressionsToBeDeoptimizedByKey.values()) {
			for (const expression of expressionsToBeDeoptimized) {
				expression.deoptimizeCache();
			}
		}
		for (const expression of this.additionalExpressionsToBeDeoptimized) {
			expression.deoptimizePath(UNKNOWN_PATH);
		}
	}

	private deoptimizeCachedIntegerEntities() {
		for (const [
			key,
			expressionsToBeDeoptimized
		] of this.expressionsToBeDeoptimizedByKey.entries()) {
			if (typeof key === 'string' && INTEGER_REG_EXP.test(key)) {
				for (const expression of expressionsToBeDeoptimized) {
					expression.deoptimizeCache();
				}
			}
		}
		for (const expression of this.additionalExpressionsToBeDeoptimized) {
			expression.deoptimizePath(UNKNOWN_INTEGER_PATH);
		}
	}

	private getMemberExpression(key: ObjectPathKey): ExpressionEntity | null {
		if (
			this.hasLostTrack ||
			this.hasUnknownDeoptimizedProperty ||
			!isConcreteKey(key) ||
			(this.hasUnknownDeoptimizedInteger && typeof key === 'string' && INTEGER_REG_EXP.test(key)) ||
			this.deoptimizedPaths.get(key)
		) {
			return UNKNOWN_EXPRESSION;
		}
		const properties = this.propertiesAndGettersByKey.get(key);
		if (properties?.length === 1) {
			return properties[0];
		}
		if (
			properties ||
			this.unmatchablePropertiesAndGetters.length > 0 ||
			(this.unknownIntegerProps.length > 0 && typeof key === 'string' && INTEGER_REG_EXP.test(key))
		) {
			return UNKNOWN_EXPRESSION;
		}
		return null;
	}

	private getMemberExpressionAndTrackDeopt(
		key: ObjectPathKey,
		origin: DeoptimizableEntity
	): ExpressionEntity | null {
		if (!isConcreteKey(key)) {
			return UNKNOWN_EXPRESSION;
		}
		const expression = this.getMemberExpression(key);
		if (!(expression === UNKNOWN_EXPRESSION || this.immutable)) {
			let expressionsToBeDeoptimized = this.expressionsToBeDeoptimizedByKey.get(key);
			if (!expressionsToBeDeoptimized) {
				this.expressionsToBeDeoptimizedByKey.set(key, (expressionsToBeDeoptimized = []));
			}
			expressionsToBeDeoptimized.push(origin);
		}
		return expression;
	}
}
