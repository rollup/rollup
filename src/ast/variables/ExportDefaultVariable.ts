import type { AstContext } from '../../Module';
import ClassDeclaration from '../nodes/ClassDeclaration';
import type ExportDefaultDeclaration from '../nodes/ExportDefaultDeclaration';
import FunctionDeclaration from '../nodes/FunctionDeclaration';
import Identifier, { type IdentifierWithVariable } from '../nodes/Identifier';
import type IdentifierBase from '../nodes/shared/IdentifierBase';
import { EMPTY_PATH } from '../utils/PathTracker';
import LocalVariable from './LocalVariable';
import UndefinedVariable from './UndefinedVariable';
import type { UsedPlace, default as Variable } from './Variable';

export default class ExportDefaultVariable extends LocalVariable {
	hasId = false;

	private readonly originalId: IdentifierWithVariable | null = null;
	private originalVariable: Variable | null = null;
	private referencedEarly = false;

	constructor(exportDefaultDeclaration: ExportDefaultDeclaration, context: AstContext) {
		super(
			'default',
			exportDefaultDeclaration,
			exportDefaultDeclaration.declaration,
			EMPTY_PATH,
			context,
			exportDefaultDeclaration.declaration instanceof FunctionDeclaration
				? 'function'
				: exportDefaultDeclaration.declaration instanceof ClassDeclaration
					? 'class'
					: 'const'
		);
		const declaration = exportDefaultDeclaration.declaration;
		if (
			(declaration instanceof FunctionDeclaration || declaration instanceof ClassDeclaration) &&
			declaration.id
		) {
			this.hasId = true;
			this.originalId = declaration.id;
		} else if (declaration instanceof Identifier) {
			this.originalId = declaration as IdentifierWithVariable;
		}
	}

	addReference(identifier: IdentifierBase): void {
		if (!this.hasId) {
			this.name = identifier.name;
		}
		this.markReferencedFrom(identifier);
	}

	addUsedPlace(usedPlace: UsedPlace): void {
		const original = this.getOriginalVariable();
		if (original === this) {
			super.addUsedPlace(usedPlace);
		} else {
			original.addUsedPlace(usedPlace);
		}
	}

	forbidName(name: string) {
		const original = this.getOriginalVariable();
		if (original === this) {
			super.forbidName(name);
		} else {
			original.forbidName(name);
		}
	}

	getAssignedVariableName(): string | null {
		return (this.originalId && this.originalId.name) || null;
	}

	getBaseVariableName(): string {
		const original = this.getOriginalVariable();
		return original === this ? super.getBaseVariableName() : original.getBaseVariableName();
	}

	getDirectOriginalVariable(): Variable | null {
		return this.originalId &&
			(this.hasId ||
				!(
					this.referencedEarly ||
					this.originalId.isPossibleTDZ() ||
					this.originalId.variable.isReassigned ||
					this.originalId.variable.isTargetOfAssignment ||
					this.originalId.variable instanceof UndefinedVariable ||
					// this avoids a circular dependency
					'syntheticNamespace' in this.originalId.variable
				))
			? this.originalId.variable
			: null;
	}

	/**
	 * Returns the namespace if this default export is just a re-export of a
	 * namespace import. Namespace variables can neither be reassigned nor be
	 * accessed in their TDZ, so this is safe to call while binding.
	 */
	getOriginalNamespaceVariable(): Variable | null {
		// eslint-disable-next-line @typescript-eslint/no-this-alias
		let current: Variable | undefined = this;
		const checkedVariables = new Set<Variable>();
		while (current instanceof ExportDefaultVariable && !checkedVariables.has(current)) {
			checkedVariables.add(current);
			if (current.hasId || !current.originalId) return null;
			current = current.originalId.variable as Variable | undefined;
		}
		return current?.isNamespace ? current : null;
	}

	getName(getPropertyAccess: (name: string) => string): string {
		const original = this.getOriginalVariable();
		return original === this
			? super.getName(getPropertyAccess)
			: original.getName(getPropertyAccess);
	}

	markReferencedFrom(usedPlace: UsedPlace): void {
		if (usedPlace.scope.context.module.firstExecIndexInCycle <= this.module.execIndex) {
			this.referencedEarly = true;
		}
	}

	getOriginalVariable(): Variable {
		if (this.originalVariable) return this.originalVariable;
		// eslint-disable-next-line @typescript-eslint/no-this-alias
		let original: Variable | null = this;
		let currentVariable: Variable;
		const checkedVariables = new Set<Variable>();
		do {
			checkedVariables.add(original);
			currentVariable = original;
			original = (currentVariable as ExportDefaultVariable).getDirectOriginalVariable();
		} while (original instanceof ExportDefaultVariable && !checkedVariables.has(original));
		return (this.originalVariable = original || currentVariable);
	}
}
