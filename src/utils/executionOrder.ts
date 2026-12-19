import type ExternalModule from '../ExternalModule';
import Module, { type DynamicImport } from '../Module';

interface OrderedExecutionUnit {
	execIndex: number;
}

const compareExecIndex = <T extends OrderedExecutionUnit>(unitA: T, unitB: T) =>
	unitA.execIndex > unitB.execIndex ? 1 : -1;

export function sortByExecutionOrder(units: OrderedExecutionUnit[]): void {
	units.sort(compareExecIndex);
}

// This process is currently faulty in so far as it only takes the first entry
// module into account and assumes that dynamic imports are imported in a
// certain order.
// A better algorithm would follow every possible execution path and mark which
// modules are executed before or after which other modules. THen the chunking
// would need to take care that in each chunk, all modules are always executed
// in the same sequence.
export function analyseModuleExecution(entryModules: readonly Module[]): {
	cyclePaths: string[][];
	orderedModules: Module[];
} {
	let nextExecIndex = 0;
	const cyclePaths: string[][] = [];
	const analysedModules = new Set<Module | ExternalModule>();
	const dynamicImports = new Set<Module>();
	const parents = new Map<Module | ExternalModule, Module | null>();
	const orderedModules: Module[] = [];

	const handleSyncLoadedModule = (module: Module | ExternalModule, parent: Module) => {
		if (parents.has(module)) {
			if (!analysedModules.has(module)) {
				cyclePaths.push(getCyclePath(module as Module, parent, parents));
			}
			return;
		}
		parents.set(module, parent);
		analyseModule(module);
	};

	const analyseModule = (module: Module | ExternalModule) => {
		if (module instanceof Module) {
			for (const dependency of module.dependencies) {
				handleSyncLoadedModule(dependency, module);
			}

			for (const dependency of module.implicitlyLoadedBefore) {
				dynamicImports.add(dependency);
			}
			for (const dynamicImport of module.dynamicImports) {
				const synchronousDependency = getSynchronousDynamicDependency(dynamicImport);
				if (synchronousDependency) {
					handleSyncLoadedModule(synchronousDependency, module);
				} else {
					const { resolution } = dynamicImport.node;
					if (resolution instanceof Module) {
						dynamicImports.add(resolution);
					}
				}
			}
			orderedModules.push(module);
		}

		module.execIndex = nextExecIndex++;
		analysedModules.add(module);
	};

	for (const currentEntry of entryModules) {
		if (!parents.has(currentEntry)) {
			parents.set(currentEntry, null);
			analyseModule(currentEntry);
		}
	}
	for (const currentEntry of dynamicImports) {
		if (!parents.has(currentEntry)) {
			parents.set(currentEntry, null);
			analyseModule(currentEntry);
		}
	}

	setFirstExecIndexInCycle(orderedModules);

	return { cyclePaths, orderedModules };
}

function getCyclePath(
	module: Module,
	parent: Module,
	parents: ReadonlyMap<Module | ExternalModule, Module | null>
): string[] {
	const cycleSymbol = Symbol(module.id);
	const path = [module.id];
	let nextModule = parent;
	module.cycles.add(cycleSymbol);
	while (nextModule !== module) {
		nextModule.cycles.add(cycleSymbol);
		path.push(nextModule.id);
		nextModule = parents.get(nextModule)!;
	}
	path.push(path[0]);
	path.reverse();
	return path;
}

function getSynchronousDynamicDependency({
	node: { resolution, scope }
}: DynamicImport): Module | null {
	return resolution instanceof Module && scope.context.usesTopLevelAwait ? resolution : null;
}

function setFirstExecIndexInCycle(modules: readonly Module[]): void {
	const dependentsByModule = new Map<Module, Module[]>();
	const addDependent = (dependency: Module, dependent: Module): void => {
		const dependents = dependentsByModule.get(dependency);
		if (dependents) {
			dependents.push(dependent);
		} else {
			dependentsByModule.set(dependency, [dependent]);
		}
	};
	for (const module of modules) {
		for (const dependency of module.dependencies) {
			if (dependency instanceof Module) addDependent(dependency, module);
		}
		for (const dynamicImport of module.dynamicImports) {
			const dependency = getSynchronousDynamicDependency(dynamicImport);
			if (dependency) addDependent(dependency, module);
		}
	}

	// The execution order is a depth-first post-order, so walking the reversed
	// dependency graph in reverse order groups modules that can reach each other.
	const visitedModules = new Set<Module>();
	for (let index = modules.length - 1; index >= 0; index--) {
		const startModule = modules[index];
		if (visitedModules.has(startModule)) continue;
		visitedModules.add(startModule);
		const groupModules = [startModule];
		let firstExecIndex = startModule.execIndex;
		for (let memberIndex = 0; memberIndex < groupModules.length; memberIndex++) {
			const member = groupModules[memberIndex];
			firstExecIndex = Math.min(firstExecIndex, member.execIndex);
			for (const dependent of dependentsByModule.get(member) || []) {
				if (!visitedModules.has(dependent)) {
					visitedModules.add(dependent);
					groupModules.push(dependent);
				}
			}
		}
		for (const member of groupModules) {
			member.firstExecIndexInCycle = firstExecIndex;
		}
	}
}
