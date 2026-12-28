import type MagicString from 'magic-string';
import type { RenderOptions } from '../../utils/renderHelpers';
import UNASSIGNED from '../../utils/unassigned';
import type { DeoptimizableEntity } from '../DeoptimizableEntity';
import { type HasEffectsContext, type InclusionContext } from '../ExecutionContext';
import type TrackingScope from '../scopes/TrackingScope';
import { EMPTY_PATH, SHARED_RECURSION_TRACKER } from '../utils/PathTracker';
import { tryCastLiteralValueToBoolean } from '../utils/tryCastLiteralValueToBoolean';
import type Variable from '../variables/Variable';
import type Identifier from './Identifier';
import type * as nodes from './node-unions';
import * as NodeType from './NodeType';
import type { LiteralValueOrUnknown } from './shared/Expression';
import {
	doNotDeoptimize,
	type IncludeChildren,
	NodeBase,
	onlyIncludeSelfNoDeoptimize
} from './shared/Node';

export default class IfStatement extends NodeBase implements DeoptimizableEntity {
	declare parent: nodes.IfStatementParent;
	declare alternate: nodes.Statement | null;
	declare consequent: nodes.Statement;
	declare test: nodes.Expression;
	declare type: NodeType.tIfStatement;

	alternateScope?: TrackingScope;
	declare consequentScope: TrackingScope;
	private testValue: LiteralValueOrUnknown | typeof UNASSIGNED = UNASSIGNED;
	private isComputingTestValue = false;
	private wasInvalidatedWhileComputing = false;

	deoptimizeCache(): void {
		if (this.isComputingTestValue) {
			this.wasInvalidatedWhileComputing = true;
			return;
		}
		if (this.testValue === UNASSIGNED) return;
		this.testValue = UNASSIGNED;
		// Request another pass so that the inclusion decisions are based on the
		// recomputed test value before "render" observes it
		this.scope.context.requestTreeshakingPass();
	}

	hasEffects(context: HasEffectsContext): boolean {
		if (this.test.hasEffects(context)) {
			return true;
		}
		const testValue = this.getTestValue();
		if (typeof testValue === 'symbol') {
			const { brokenFlow } = context;
			if (this.consequent.hasEffects(context)) return true;
			const consequentBrokenFlow = context.brokenFlow;
			context.brokenFlow = brokenFlow;
			if (this.alternate === null) return false;
			if (this.alternate.hasEffects(context)) return true;
			context.brokenFlow = context.brokenFlow && consequentBrokenFlow;
			return false;
		}
		return testValue ? this.consequent.hasEffects(context) : !!this.alternate?.hasEffects(context);
	}

	include(context: InclusionContext, includeChildrenRecursively: IncludeChildren): void {
		this.included = true;
		if (includeChildrenRecursively) {
			this.includeRecursively(includeChildrenRecursively, context);
		} else {
			const testValue = this.getTestValue();
			if (typeof testValue === 'symbol') {
				this.includeUnknownTest(context);
			} else {
				this.includeKnownTest(context, testValue);
			}
		}
	}

	render(code: MagicString, options: RenderOptions): void {
		const {
			snippets: { getPropertyAccess }
		} = options;
		// Note that unknown test values are always included
		const testValue = this.getTestValue();
		const hoistedDeclarations: Identifier[] = [];
		const includesIfElse = this.test.included;
		const noTreeshake = !this.scope.context.options.treeshake;
		if (includesIfElse) {
			this.test.render(code, options);
		} else {
			code.remove(this.start, this.consequent.start);
		}
		if (this.consequent.included && (noTreeshake || typeof testValue === 'symbol' || testValue)) {
			this.consequent.render(code, options);
		} else {
			code.overwrite(this.consequent.start, this.consequent.end, includesIfElse ? ';' : '');
			hoistedDeclarations.push(...this.consequentScope.hoistedDeclarations);
		}
		if (this.alternate) {
			if (this.alternate.included && (noTreeshake || typeof testValue === 'symbol' || !testValue)) {
				if (includesIfElse) {
					if (code.original.charCodeAt(this.alternate.start - 1) === 101) {
						code.prependLeft(this.alternate.start, ' ');
					}
				} else {
					code.remove(this.consequent.end, this.alternate.start);
				}
				this.alternate.render(code, options);
			} else {
				if (includesIfElse && this.shouldKeepAlternateBranch()) {
					code.overwrite(this.alternate.start, this.end, ';');
				} else {
					code.remove(this.consequent.end, this.end);
				}
				hoistedDeclarations.push(...this.alternateScope!.hoistedDeclarations);
			}
		}
		this.renderHoistedDeclarations(hoistedDeclarations, code, getPropertyAccess);
	}

	private getTestValue(): LiteralValueOrUnknown {
		if (this.testValue === UNASSIGNED) {
			this.isComputingTestValue = true;
			try {
				do {
					this.wasInvalidatedWhileComputing = false;
					this.testValue = tryCastLiteralValueToBoolean(
						this.test.getLiteralValueAtPath(EMPTY_PATH, SHARED_RECURSION_TRACKER, this)
					);
				} while (this.wasInvalidatedWhileComputing);
			} finally {
				this.isComputingTestValue = false;
			}
		}
		return this.testValue;
	}

	private includeKnownTest(context: InclusionContext, testValue: LiteralValueOrUnknown) {
		if (this.test.shouldBeIncluded(context)) {
			this.test.include(context, false);
		}
		if (testValue && this.consequent.shouldBeIncluded(context)) {
			this.consequent.include(context, false, { asSingleStatement: true });
		}
		if (!testValue && this.alternate?.shouldBeIncluded(context)) {
			this.alternate.include(context, false, { asSingleStatement: true });
		}
	}

	private includeRecursively(
		includeChildrenRecursively: true | 'variables',
		context: InclusionContext
	) {
		this.test.include(context, includeChildrenRecursively);
		const { brokenFlow } = context;
		this.consequent.include(context, includeChildrenRecursively);
		const consequentBrokenFlow = context.brokenFlow;
		context.brokenFlow = brokenFlow;
		this.alternate?.include(context, includeChildrenRecursively);
		context.brokenFlow = context.brokenFlow && consequentBrokenFlow;
	}

	private includeUnknownTest(context: InclusionContext) {
		this.test.include(context, false);
		const { brokenFlow } = context;
		let consequentBrokenFlow = brokenFlow;
		if (this.consequent.shouldBeIncluded(context)) {
			this.consequent.include(context, false, { asSingleStatement: true });
			consequentBrokenFlow = context.brokenFlow;
			context.brokenFlow = brokenFlow;
		}
		if (this.alternate?.shouldBeIncluded(context)) {
			this.alternate.include(context, false, { asSingleStatement: true });
			context.brokenFlow = context.brokenFlow && consequentBrokenFlow;
		}
	}

	private renderHoistedDeclarations(
		hoistedDeclarations: readonly Identifier[],
		code: MagicString,
		getPropertyAccess: (name: string) => string
	) {
		const hoistedVariables = [
			...new Set(
				hoistedDeclarations.map(identifier => {
					const variable = identifier.variable!;
					return this.shouldHoistVariable(variable) ? variable.getName(getPropertyAccess) : '';
				})
			)
		]
			.filter(Boolean)
			.join(', ');
		if (hoistedVariables) {
			const parentType = this.parent.type;
			const needsBraces = parentType !== NodeType.Program && parentType !== NodeType.BlockStatement;
			code.prependRight(this.start, `${needsBraces ? '{ ' : ''}var ${hoistedVariables}; `);
			if (needsBraces) {
				code.appendLeft(this.end, ` }`);
			}
		}
	}

	private shouldHoistVariable(variable: Variable): boolean {
		return (
			variable.included &&
			variable.renderBaseName === null &&
			variable.getHoistedVariable()?.renderBaseName == null
		);
	}

	private shouldKeepAlternateBranch() {
		let currentParent: nodes.AstNode | null = this.parent;
		do {
			if (currentParent.type === NodeType.IfStatement && currentParent.alternate) {
				return true;
			}
			if (currentParent.type === NodeType.BlockStatement) {
				return false;
			}
			currentParent = currentParent.parent;
		} while (currentParent);
		return false;
	}
}

IfStatement.prototype.includeNode = onlyIncludeSelfNoDeoptimize;
IfStatement.prototype.applyDeoptimizations = doNotDeoptimize;
