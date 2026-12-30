import RESERVED_NAMES from './RESERVED_NAMES';
import { toBase64 } from './base64';

export function getSafeName(
	baseName: string,
	usedNames: Set<string>,
	forbiddenNames: Set<string> | null,
	nextSuffixByName?: Map<string, number>
): string {
	let safeName = baseName;
	let suffix = 0;
	let firstForbiddenSuffix: number | undefined;
	while (true) {
		if (!usedNames.has(safeName) && !RESERVED_NAMES.has(safeName)) {
			if (!forbiddenNames?.has(safeName)) break;
			// A suffix forbidden for this variable may be available to the next one.
			if (suffix) firstForbiddenSuffix ??= suffix;
		}
		suffix = suffix ? suffix + 1 : (nextSuffixByName?.get(baseName) ?? 1);
		safeName = `${baseName}$${toBase64(suffix)}`;
	}
	if (suffix) nextSuffixByName?.set(baseName, firstForbiddenSuffix ?? suffix + 1);
	usedNames.add(safeName);
	return safeName;
}
