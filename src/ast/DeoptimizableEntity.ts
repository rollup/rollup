export interface DeoptimizableEntity {
	deoptimizeCache(): void;
}

export const NOOP_DEOPTIMIZABLE_ENTITY: DeoptimizableEntity = {
	deoptimizeCache() {}
};
