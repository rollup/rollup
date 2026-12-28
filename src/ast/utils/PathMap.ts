import UNASSIGNED from '../../utils/unassigned';
import type { ObjectPath, ObjectPathKey } from './PathTracker';

export class PathMap<T> {
	value: T | typeof UNASSIGNED = UNASSIGNED;
	private children: Map<ObjectPathKey, PathMap<T>> | null = null;

	at(path: ObjectPath): PathMap<T> {
		return this.atOffset(path, 0);
	}

	private atOffset(path: ObjectPath, offset: number): PathMap<T> {
		if (offset === path.length) return this;
		const key = path[offset] as ObjectPathKey;
		const children = this.children;
		if (children) {
			const existing = children.get(key);
			if (existing) return existing.atOffset(path, offset + 1);
		}
		const child = new PathMap<T>();
		if (children) {
			children.set(key, child);
		} else {
			this.children = new Map([[key, child]]);
		}
		return child.atOffset(path, offset + 1);
	}
}
