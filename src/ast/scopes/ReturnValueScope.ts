import type { NodeInteractionCalled } from '../NodeInteractions';
import type { IdentifierWithVariable } from '../nodes/Identifier';
import { type ExpressionEntity, UNKNOWN_EXPRESSION } from '../nodes/shared/Expression';
import FunctionBase from '../nodes/shared/FunctionBase';
import { MultiExpression, type ReturnExpressionEntry } from '../nodes/shared/MultiExpression';
import { ReturnedIdentifier } from '../nodes/shared/ReturnedIdentifier';
import SpreadElement from '../nodes/SpreadElement';
import { isIdentifierNode } from '../utils/identifyNode';
import { EMPTY_PATH, UNKNOWN_PATH } from '../utils/PathTracker';
import type { ReturnReachability } from '../utils/ReturnReachability';
import { UNDEFINED_EXPRESSION } from '../values';
import LocalVariable from '../variables/LocalVariable';
import type Variable from '../variables/Variable';
import type ChildScope from './ChildScope';
import ParameterScope from './ParameterScope';

export default class ReturnValueScope extends ParameterScope {
	private returnExpression: ExpressionEntity | null = null;
	private readonly returnExpressions: ReturnExpressionEntry[] = [];
	private returnExpressionsAnalysed = false;
	private returnExpressionDependenciesDeoptimized = false;
	private readonly mutatedVariables = new Set<LocalVariable>();
	private outerMutations: boolean | null = null;
	private hasUnresolvedLocalCall = false;
	private readonly calledFunctionScopes = new Set<ReturnValueScope>();
	private readonly calledLocalVariables = new Set<LocalVariable>();

	addReturnExpression(
		expression: ExpressionEntity,
		reachability: ReturnReachability | null = null
	): void {
		this.returnExpressions.push({ expression, reachability });
	}

	markReturnExpressionsAnalysed(): void {
		if (this.returnExpressionsAnalysed) return;
		this.returnExpressionsAnalysed = true;
		for (const { reachability } of this.returnExpressions) {
			reachability?.markReturnExpressionsAnalysed();
		}
	}

	deoptimizeArgumentsOnCall({ args }: NodeInteractionCalled): void {
		const { parameters } = this;
		let position = 0;
		for (; position < args.length - 1; position++) {
			// Only the "this" argument arg[0] can be null
			const argument = args[position + 1]!;
			if (argument instanceof SpreadElement) {
				// This deoptimizes the current and remaining parameters and arguments
				for (; position < parameters.length; position++) {
					args[position + 1]?.deoptimizePath(UNKNOWN_PATH);
					for (const variable of parameters[position]) {
						variable.markReassigned();
					}
				}
				break;
			}
			if (this.hasRest && position >= parameters.length - 1) {
				argument.deoptimizePath(UNKNOWN_PATH);
			} else {
				const variables = parameters[position];
				if (variables) {
					for (const variable of variables) {
						variable.addArgumentForDeoptimization(argument);
					}
				}
				this.addArgumentToBeDeoptimized(argument);
			}
		}
		const nonRestParameterLength = this.hasRest ? parameters.length - 1 : parameters.length;
		for (; position < nonRestParameterLength; position++) {
			for (const variable of parameters[position]) {
				variable.addArgumentForDeoptimization(UNDEFINED_EXPRESSION);
			}
		}
	}

	deoptimizeReturnExpressionDependencies(): void {
		if (this.returnExpressionDependenciesDeoptimized) return;
		this.returnExpressionDependenciesDeoptimized = true;
		this.deoptimizeVariablesInScope(this);
	}

	getReturnExpression(): ExpressionEntity {
		if (this.returnExpression === null) this.updateReturnExpression();
		return this.returnExpression!;
	}

	getReturnValueScope(): ReturnValueScope {
		return this;
	}

	hasOuterMutations(): boolean {
		if (this.outerMutations === null) {
			const ownVariables = new Set<LocalVariable>();
			this.collectOwnVariables(this, ownVariables);
			this.outerMutations = this.hasOuterMutation(this, ownVariables, new Set());
		}
		return this.outerMutations;
	}

	addCalledFunctionScope(scope: ReturnValueScope): void {
		this.calledFunctionScopes.add(scope);
	}

	addCalledLocalVariable(variable: LocalVariable): void {
		this.calledLocalVariables.add(variable);
	}

	markUnresolvedLocalCall(): void {
		this.hasUnresolvedLocalCall = true;
	}

	markVariableMutation(variable: Variable): void {
		if (variable instanceof LocalVariable) {
			this.mutatedVariables.add(variable);
		}
	}

	private hasOuterMutation(
		scope: ReturnValueScope,
		ownVariables: Set<LocalVariable>,
		visitedScopes: Set<ReturnValueScope>
	): boolean {
		if (visitedScopes.has(scope)) return false;
		visitedScopes.add(scope);
		if (scope.hasUnresolvedLocalCall) return true;
		for (const variable of scope.calledLocalVariables) {
			if (
				variable.isReassigned ||
				variable.isTargetOfAssignment ||
				!(variable.init instanceof FunctionBase)
			) {
				return true;
			}
			if (this.hasOuterMutation(variable.init.scope, ownVariables, visitedScopes)) {
				return true;
			}
		}
		for (const variable of scope.mutatedVariables) {
			if (!ownVariables.has(variable)) return true;
		}
		for (const calledScope of scope.calledFunctionScopes) {
			if (this.hasOuterMutation(calledScope, ownVariables, visitedScopes)) return true;
		}
		return false;
	}

	deoptimizeAllParameters() {
		for (const parameter of this.parameters) {
			for (const variable of parameter) {
				variable.deoptimizePath(UNKNOWN_PATH);
				variable.markReassigned();
			}
		}
	}

	reassignAllParameters() {
		for (const parameter of this.parameters) {
			for (const variable of parameter) {
				variable.markReassigned();
			}
		}
	}

	protected addArgumentToBeDeoptimized(_argument: ExpressionEntity) {}

	private updateReturnExpression() {
		const { returnExpressions } = this;
		const firstExpression = returnExpressions[0]?.expression;
		if (!firstExpression) {
			this.returnExpression = UNKNOWN_EXPRESSION;
			return;
		}
		// The same variable returned on all paths can be resolved to that variable
		if (this.returnExpressionsResolveToSameVariable(firstExpression)) {
			const resolvedExpression = firstExpression.variable.isTargetOfAssignment
				? new ReturnedIdentifier(firstExpression)
				: firstExpression;
			this.returnExpression = MultiExpression.ofReturnExpressions(
				returnExpressions.map(({ reachability }) => ({
					expression: resolvedExpression,
					reachability
				}))
			);
			return;
		}
		this.returnExpression = MultiExpression.ofReturnExpressions(
			returnExpressions.map(({ expression, reachability }) => ({
				expression:
					isIdentifierNode(expression) && expression.variable?.isTargetOfAssignment
						? new ReturnedIdentifier(expression as IdentifierWithVariable)
						: expression,
				reachability
			}))
		);
	}

	private collectOwnVariables(scope: ChildScope, variables: Set<LocalVariable>): void {
		for (const variable of scope.variables.values()) {
			if (variable instanceof LocalVariable) {
				variables.add(variable);
			}
		}
		for (const child of scope.children) {
			if (!(child instanceof ReturnValueScope)) {
				this.collectOwnVariables(child, variables);
			}
		}
	}

	private deoptimizeVariablesInScope(scope: ChildScope): void {
		for (const variable of scope.variables.values()) {
			if (variable instanceof LocalVariable) {
				variable.markPropertiesDeoptimized();
				if (variable.isTargetOfAssignment) {
					variable.deoptimizePath(EMPTY_PATH);
				}
			}
		}
		for (const child of scope.children) {
			if (!(child instanceof ReturnValueScope)) {
				this.deoptimizeVariablesInScope(child);
			}
		}
	}

	private returnExpressionsResolveToSameVariable(
		firstExpression: ExpressionEntity
	): firstExpression is IdentifierWithVariable {
		if (!isIdentifierNode(firstExpression) || firstExpression.variable === null) {
			return false;
		}
		return this.returnExpressions.every(({ expression }) => {
			return isIdentifierNode(expression) && expression.variable === firstExpression.variable;
		});
	}
}
