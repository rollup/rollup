#!/usr/bin/env node

import { cp, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chdir } from 'node:process';
import { fileURLToPath } from 'node:url';
import { readJson, runPublish } from './helpers.ts';
import publishWasmNodePackage from './publish-wasm-node-package.ts';
import { CHANGELOG, MAIN_PACKAGE } from './release-constants.ts';
import { getChangelogEntry, getCurrentCommitMessage } from './release-helpers.ts';

// We execute everything from the main directory
chdir(fileURLToPath(new URL('..', import.meta.url)));

const BUILD_ONLY_OPTIONAL_DEPENDENCY = '@napi-rs/lzma-linux-x64-gnu';

await verifyDistributionHasNoNativeBinaries();

const version = await getCurrentCommitMessage();
const matched = /^\d+\.\d+\.\d+(-\d+)?$/.exec(version);

if (!matched) {
	throw new Error(
		`The commit message "${version}" does not satisfy the patterns 0.0.0 or 0.0.0-0.`
	);
}
const isPreRelease = !!matched[1];
if (!isPreRelease) {
	await verifyChangelogEntry(version);
}

await runPublish('npm', ['publish'], {
	cwd: path.resolve('browser'),
	skipIfAlreadyPublished: true
});
await publishWasmNodePackage();
await copyLicenseFileToPlatformPackages();

const { optionalDependencies } = await readJson(MAIN_PACKAGE);
// napi echoes the "already published" error for every package it skips, so that text in the
// output does not mean the command succeeded.
await runPublish('npm', ['run', 'prepublish:napi']);
const mainPackage = await readJson(MAIN_PACKAGE);
const publishedOptionalDependencies = {
	...optionalDependencies,
	...mainPackage.optionalDependencies
};
// Only needed to build the native artifacts in CI (see "comments" in package.json), consumers
// must not install it.
delete publishedOptionalDependencies[BUILD_ONLY_OPTIONAL_DEPENDENCY];
await writeFile(
	MAIN_PACKAGE,
	JSON.stringify({ ...mainPackage, optionalDependencies: publishedOptionalDependencies }, null, 2)
);

/**
 * npm always includes a LICENSE.md from the package directory, so the platform
 * packages receive the license file without listing it in their "files" field.
 */
async function copyLicenseFileToPlatformPackages() {
	const platformDirectories = await readdir('npm', { withFileTypes: true });
	await Promise.all(
		platformDirectories
			.filter(entry => entry.isDirectory())
			.map(entry => cp('LICENSE.md', path.join('npm', entry.name, 'LICENSE.md')))
	);
}

async function verifyDistributionHasNoNativeBinaries(): Promise<void> {
	const nativeBinaries = (await readdir('dist')).filter(file => file.endsWith('.node'));
	if (nativeBinaries.length > 0) {
		throw new Error(
			`Refusing to publish because "dist" contains native binaries: ${nativeBinaries.join(', ')}`
		);
	}
}

async function verifyChangelogEntry(version: string): Promise<void> {
	const changelog = await readFile(CHANGELOG, 'utf8');
	const entry = getChangelogEntry(changelog, version);
	if (entry === null) {
		throw new Error(`There is no changelog entry for version "${version}".`);
	}
	if (entry.text.includes('[replace me]')) {
		throw new Error(
			`The changelog entry must not contain placeholders. The text was:\n${entry.text}`
		);
	}
}
