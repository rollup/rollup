import ExternalModule from '../ExternalModule';
import type Module from '../Module';
import type { ChunkDescription } from './chunkAssignment';
import { getStaticDependencies } from './getStaticDependencies';

type Assignment = Pick<ChunkDescription, 'alias' | 'modules'>;

interface ModuleExecution {
	hasEffects: boolean;
	lastEntry: Module | null;
	minNewDependencies: number;
	previousInChunk: Module | undefined;
	splitBefore: boolean;
	visits: number;
}

// Modules loaded by the same entries need not execute together. Only split
// chunks if loading an entry on its own would actually reorder side effects.
export function preserveExecutionOrder(
	chunks: ChunkDescription[],
	entries: readonly Module[],
	chunkByModule: Map<Module, ChunkDescription>
): Assignment[] {
	const execution = new Map<Module, ModuleExecution>();
	const effects = new Map<ChunkDescription, Module[]>();
	for (const chunk of chunks) {
		const chunkEffects = [];
		let previousInChunk;
		for (const module of chunk.modules) {
			// The optimizer may have moved the module to a different chunk.
			chunkByModule.set(module, chunk);
			const hasEffects = !chunk.pure && module.hasEffects();
			if (hasEffects) chunkEffects.push(module);
			execution.set(module, {
				hasEffects,
				lastEntry: null,
				minNewDependencies: Infinity,
				previousInChunk,
				splitBefore: false,
				visits: 0
			});
			previousInChunk = module;
		}
		effects.set(chunk, chunkEffects);
	}

	const dependencies = new Map<ChunkDescription, Set<ChunkDescription>>();
	const affected = new Set<ChunkDescription>();
	for (const entry of entries) {
		const expected = getEntryEffects(entry, execution);
		if (expected.length < 2) continue;
		let index = 0;
		let conflict = false;
		const loaded = new Set<ChunkDescription>();
		function load(chunk: ChunkDescription) {
			if (loaded.has(chunk)) return;
			loaded.add(chunk);
			let imports = dependencies.get(chunk);
			if (!imports) {
				// Use the same import order as Chunk.link, not the order in
				// which the optimizer happened to encounter the dependencies.
				imports =
					chunk.dependencies.size < 2
						? chunk.dependencies
						: getStaticDependencies(chunk, chunk.modules, chunkByModule);
				dependencies.set(chunk, imports);
			}
			for (const dependency of imports) load(dependency);
			for (const module of effects.get(chunk) || []) {
				if (module !== expected[index++]) conflict = true;
			}
		}
		load(chunkByModule.get(entry)!);
		// Manual chunks can deliberately load extra modules.
		if (conflict && index === expected.length) {
			for (const chunk of loaded) affected.add(chunk);
		}
	}
	if (affected.size === 0) return chunks;

	// Splitting a dependency can change the import order of chunks used
	// only by other entries, so check their boundaries as well.
	for (const chunk of affected) {
		for (const importer of chunk.dependentChunks) affected.add(importer);
	}
	const result: Assignment[] = [];
	for (const chunk of chunks) {
		if (
			!affected.has(chunk) ||
			chunk.alias !== null ||
			(chunk.pure && !chunk.dependencies.size) ||
			chunk.modules.some(module => module.cycles.size)
		) {
			result.push(chunk);
		} else {
			splitChunk(chunk, execution, result);
		}
	}
	return result;
}

// Traverse the included graph in evaluation order once per static entry.
// Keep only the current entry's effects and combine the constraints on each
// module in place instead of storing every entry's execution order.
function getEntryEffects(entry: Module, execution: ReadonlyMap<Module, ModuleExecution>) {
	const effects: Module[] = [];
	let previous: Module | undefined;
	let finished = 0;
	function visit(module: Module) {
		const info = execution.get(module);
		// Top-level awaiting cycle singletons are never merged.
		if (!info || info.lastEntry === entry) return;
		info.lastEntry = entry;
		const start = finished;
		for (const dependency of module.getDependenciesToBeIncluded()) {
			if (!(dependency instanceof ExternalModule)) visit(dependency);
		}
		if (info.hasEffects) effects.push(module);
		info.visits++;
		info.splitBefore ||= info.previousInChunk !== previous;
		info.minNewDependencies = Math.min(info.minNewDependencies, finished - start);
		previous = module;
		finished++;
	}
	visit(entry);
	return effects;
}

function splitChunk(
	chunk: ChunkDescription,
	execution: ReadonlyMap<Module, ModuleExecution>,
	result: Assignment[]
) {
	const { modules } = chunk;
	let start = 0;
	const position = new Map<Module, number>();
	for (const [index, module] of modules.entries()) {
		const { minNewDependencies, previousInChunk, splitBefore, visits } = execution.get(module)!;
		// Keep runs that are consecutive in every entry. After merging, an
		// empty entry may follow a module also visited without that entry.
		if (
			previousInChunk &&
			visits &&
			(splitBefore ||
				execution.get(previousInChunk)!.visits !== visits ||
				hasEarlierDependency(module, position, index - minNewDependencies))
		) {
			result.push({ alias: null, modules: modules.slice(start, index) });
			start = index;
			position.clear();
		}
		position.set(module, index);
	}
	result.push(start === 0 ? chunk : { alias: null, modules: modules.slice(start) });
}

// getStaticDependencies walks backwards from the last module. If it reaches
// a dependency evaluated before we entered this module, that dependency's
// imports could be moved past another import. The newly evaluated dependencies
// form a suffix of the run preceding the module in every entry.
function hasEarlierDependency(
	module: Module,
	position: ReadonlyMap<Module, number>,
	first: number
) {
	for (const dependency of module.getDependenciesToBeIncluded()) {
		if (
			!(dependency instanceof ExternalModule) &&
			(position.get(dependency) ?? Infinity) < first &&
			dependency.getDependenciesToBeIncluded().size > 0
		) {
			return true;
		}
	}
	return false;
}
