import type { AstContext } from '../../Module';
import type { InternalModuleFormat } from '../../rollup/types';
import { getSafeName } from '../../utils/safeName';
import type { InclusionContext } from '../ExecutionContext';
import type ImportExpression from '../nodes/ImportExpression';
import type { ExpressionEntity } from '../nodes/shared/Expression';
import { EMPTY_PATH, UNKNOWN_PATH } from '../utils/PathTracker';
import type Variable from '../variables/Variable';
import Scope from './Scope';

export default class ChildScope extends Scope {
	readonly accessedOutsideVariables = new Map<string, Variable>();
	private accessedDynamicImports?: Set<ImportExpression>;

	constructor(
		readonly parent: Scope,
		readonly context: AstContext
	) {
		super();
		parent.children.push(this);
	}

	addAccessedDynamicImport(importExpression: ImportExpression): void {
		(this.accessedDynamicImports || (this.accessedDynamicImports = new Set())).add(
			importExpression
		);
		if (this.parent instanceof ChildScope) {
			this.parent.addAccessedDynamicImport(importExpression);
		}
	}

	addAccessedGlobals(
		globals: readonly string[],
		accessedGlobalsByScope: Map<ChildScope, Set<string>>
	): void {
		const accessedGlobals = accessedGlobalsByScope.get(this) || new Set();
		for (const name of globals) {
			accessedGlobals.add(name);
		}
		accessedGlobalsByScope.set(this, accessedGlobals);
		if (this.parent instanceof ChildScope) {
			this.parent.addAccessedGlobals(globals, accessedGlobalsByScope);
		}
	}

	addNamespaceMemberAccess(name: string, variable: Variable): void {
		this.accessedOutsideVariables.set(name, variable);
		(this.parent as ChildScope).addNamespaceMemberAccess(name, variable);
	}

	addReturnExpression(expression: ExpressionEntity): void {
		if (this.parent instanceof ChildScope) {
			this.parent.addReturnExpression(expression);
		}
	}

	addUsedOutsideNames(
		usedNames: Set<string>,
		format: InternalModuleFormat,
		exportNamesByVariable: ReadonlyMap<Variable, readonly string[]>,
		accessedGlobalsByScope: ReadonlyMap<ChildScope, ReadonlySet<string>>
	): void {
		for (const variable of this.accessedOutsideVariables.values()) {
			this.addUsedOutsideVariableName(variable, usedNames, format, exportNamesByVariable);
		}
		// Hoisted declarations render their binding here without referencing it.
		if (this.hoistedVariables) {
			for (const variable of this.hoistedVariables.values()) {
				this.addUsedOutsideVariableName(variable, usedNames, format, exportNamesByVariable);
			}
		}
		const accessedGlobals = accessedGlobalsByScope.get(this);
		if (accessedGlobals) {
			for (const name of accessedGlobals) {
				usedNames.add(name);
			}
		}
	}

	contains(name: string): boolean {
		return this.variables.has(name) || this.parent.contains(name);
	}

	deconflict(
		format: InternalModuleFormat,
		exportNamesByVariable: ReadonlyMap<Variable, readonly string[]>,
		accessedGlobalsByScope: ReadonlyMap<ChildScope, ReadonlySet<string>>
	): void {
		const usedNames = new Set<string>();
		this.addUsedOutsideNames(usedNames, format, exportNamesByVariable, accessedGlobalsByScope);
		if (this.accessedDynamicImports) {
			for (const importExpression of this.accessedDynamicImports) {
				if (importExpression.inlineNamespace) {
					usedNames.add(importExpression.inlineNamespace.getBaseVariableName());
				}
			}
		}
		for (const [name, variable] of this.variables) {
			if (variable.included || variable.alwaysRendered) {
				variable.setRenderNames(null, getSafeName(name, usedNames, variable.forbiddenNames));
			}
		}
		for (const scope of this.children) {
			scope.deconflict(format, exportNamesByVariable, accessedGlobalsByScope);
		}
	}

	private addUsedOutsideVariableName(
		variable: Variable,
		usedNames: Set<string>,
		format: InternalModuleFormat,
		exportNamesByVariable: ReadonlyMap<Variable, readonly string[]>
	): void {
		if (!variable.included) return;
		usedNames.add(variable.getBaseVariableName());
		// In system format, exported variables are assigned via `exports(name, value)`.
		// Any scope that renders such a variable must treat `exports` as used so that a
		// nested binding of the same name does not shadow the wrapper's `exports` argument.
		if (format === 'system' && exportNamesByVariable.has(variable)) {
			usedNames.add('exports');
		}
	}

	findLexicalBoundary(): ChildScope {
		return (this.parent as ChildScope).findLexicalBoundary();
	}

	findGlobal(name: string): Variable {
		const variable = this.parent.findVariable(name);
		this.accessedOutsideVariables.set(name, variable);
		return variable;
	}

	findVariable(name: string): Variable {
		const knownVariable = this.variables.get(name) || this.accessedOutsideVariables.get(name);
		if (knownVariable) {
			return knownVariable;
		}
		const variable = this.parent.findVariable(name);
		this.accessedOutsideVariables.set(name, variable);
		return variable;
	}

	includeVisibleVariables(context: InclusionContext): void {
		const names = new Set(this.variables.keys());
		for (let scope = this.parent; scope instanceof ChildScope; scope = scope.parent) {
			for (const name of scope.variables.keys()) names.add(name);
		}
		for (const name of names) {
			if (name === 'default') continue;
			const variable = this.findVariable(name);
			this.context.includeVariableInModule(variable, UNKNOWN_PATH, context);
			variable.deoptimizePath(UNKNOWN_PATH);
			if (variable.kind !== 'const' && variable.kind !== 'other') {
				variable.deoptimizePath(EMPTY_PATH);
			}
		}
		// Imported bindings are read-only, but eval can mutate their contents.
		for (const name of this.context.importDescriptions.keys()) {
			if (names.has(name)) continue;
			const variable = this.findVariable(name);
			this.context.includeVariableInModule(variable, UNKNOWN_PATH, context);
			variable.deoptimizePath(UNKNOWN_PATH);
		}
		this.context.requestTreeshakingPass();
	}
}
