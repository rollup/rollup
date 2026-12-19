import { relative } from '../../browser/src/path';
import { basename, dirname, extname, isAbsolute, isRelative, normalize, resolve } from './path';

export function getAliasName(id: string): string {
	const base = basename(id);
	return base.slice(0, Math.max(0, base.length - extname(id).length));
}

export function getDynamicAliasName(id: string): string {
	const aliasName = getAliasName(id);
	if (aliasName !== 'index') return aliasName;
	const directoryName = basename(dirname(id));
	// with the separator, a bare drive letter and the empty name of a root path count too
	return isPathFragment(directoryName + '/') ? aliasName : directoryName;
}

export default function relativeId(id: string): string {
	if (!isAbsolute(id)) return id;
	return relative(resolve(), id);
}

export function isPathFragment(name: string): boolean {
	// starting with "/", "./", "../", "C:/", their Windows backslash
	// variants, or a lone ".."
	// A lone "." is left to the output directory check, which reports it
	// with a dedicated error.
	return name !== '.' && (isRelative(normalize(name)) || isAbsolute(name));
}

const UPPER_DIR_REGEX = /^(\.\.\/)*\.\.$/;

export function getImportPath(
	importerId: string,
	targetPath: string,
	stripJsExtension: boolean,
	ensureFileName: boolean
): string {
	while (targetPath.startsWith('../')) {
		targetPath = targetPath.slice(3);
		importerId = '_/' + importerId;
	}
	let relativePath = normalize(relative(dirname(importerId), targetPath));
	if (stripJsExtension && relativePath.endsWith('.js')) {
		relativePath = relativePath.slice(0, -3);
	}
	if (ensureFileName) {
		if (relativePath === '') return '../' + basename(targetPath);
		if (UPPER_DIR_REGEX.test(relativePath)) {
			return [...relativePath.split('/'), '..', basename(targetPath)].join('/');
		}
	}
	return relativePath ? (relativePath.startsWith('..') ? relativePath : './' + relativePath) : '.';
}
