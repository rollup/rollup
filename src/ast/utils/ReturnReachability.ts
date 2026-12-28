import type { AstContext } from '../../Module';
import type { MultiExpression } from '../nodes/shared/MultiExpression';

export class ReturnReachability {
	private hasBeenReached = false;
	private returnExpressionsAnalysed = false;
	private dependenciesDeoptimized = false;
	private dependants: Set<MultiExpression> | null = null;

	constructor(
		private readonly context: AstContext,
		private readonly deoptimizeDependencies?: () => void,
		private readonly hasUnanalysedMutations?: () => boolean
	) {}

	isReached(origin: MultiExpression): boolean {
		if (!this.returnExpressionsAnalysed && !this.dependenciesDeoptimized) {
			this.dependenciesDeoptimized = true;
			this.deoptimizeDependencies?.();
		}
		if (this.hasBeenReached && this.returnExpressionsAnalysed) return true;
		(this.dependants ??= new Set()).add(origin);
		return !this.returnExpressionsAnalysed;
	}

	isUnanalysedWithMutations(): boolean {
		return !this.returnExpressionsAnalysed && (this.hasUnanalysedMutations?.() ?? false);
	}

	markReached(): void {
		if (this.hasBeenReached) return;
		this.hasBeenReached = true;
		if (!this.returnExpressionsAnalysed) return;
		this.notifyDependants();
	}

	markReturnExpressionsAnalysed(): void {
		if (this.returnExpressionsAnalysed) return;
		this.returnExpressionsAnalysed = true;
		this.notifyDependants();
	}

	private notifyDependants(): void {
		const { dependants } = this;
		this.dependants = null;
		if (dependants?.size) {
			for (const dependant of dependants) {
				dependant.deoptimizeCache();
			}
			this.context.requestTreeshakingPass();
		}
	}
}
