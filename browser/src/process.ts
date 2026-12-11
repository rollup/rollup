interface MemoryUsage {
	heapUsed: 0;
}

export default {
	cwd(): string {
		return '/';
	},
	memoryUsage(): MemoryUsage {
		return {
			heapUsed: 0
		};
	}
};
