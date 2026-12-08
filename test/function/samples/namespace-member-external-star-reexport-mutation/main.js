import * as direct from './direct.js';
import * as transitive from './transitive.js';

const directState = { changed: false };
direct.mutate(directState);
if (!directState.changed) throw new Error('direct state was not mutated');

const transitiveState = { changed: false };
transitive.mutate(transitiveState);
if (!transitiveState.changed) throw new Error('transitive state was not mutated');

const directDeepState = { changed: false };
direct.unknown.deep(directDeepState);
if (!directDeepState.changed) throw new Error('direct deep state was not mutated');

const transitiveDeepState = { changed: false };
transitive.unknown.deep(transitiveDeepState);
if (!transitiveDeepState.changed) {
	throw new Error('transitive deep state was not mutated');
}
