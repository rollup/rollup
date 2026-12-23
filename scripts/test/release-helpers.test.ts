import type { Repo } from 'github-api';
import { describe, it } from 'mocha';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { getIncludedPRs, getPreviousReleaseTag } from '../release-helpers.ts';
import type { Workspace } from './fixtures.ts';
import { withWorkspace } from './fixtures.ts';

type PullRequestCommitsData = Awaited<ReturnType<Repo['listCommitsOnPR']>>['data'];

function createRepoStub(
	listCommitsOnPR: (pr: number) => Promise<{ data: PullRequestCommitsData }>
): Repo {
	return {
		async createRelease() {},
		async getPullRequest(pr: number) {
			return { data: { body: null, user: { login: `author-${pr}` } } };
		},
		listCommitsOnPR,
		async listPullRequests() {
			return { data: [] };
		}
	};
}

function createGithubResponseError(status: number, statusText: string, message: string): Error {
	const error = new Error(`${status} error making request GET /pulls/101/commits: "${statusText}"`);
	return Object.assign(error, { response: { data: { message }, status }, status });
}

describe('getPreviousReleaseTag', () => {
	it('picks the semantically highest strict release tag even when it differs from the alphabetical maximum', async () => {
		await withWorkspace({}, async (workspace: Workspace) => {
			workspace.gitInWorkspace(['tag', 'v4.100.0']);
			process.chdir(workspace.repoPath);
			assert.equal(await getPreviousReleaseTag(), 'v4.100.0');
		});
	});

	it('picks the semantically highest tag comparing semver, not lexicographically', async () => {
		await withWorkspace({}, async (workspace: Workspace) => {
			workspace.gitInWorkspace(['tag', 'v4.10.0']);
			process.chdir(workspace.repoPath);
			assert.equal(await getPreviousReleaseTag(), 'v4.10.0');
		});
	});

	it('excludes the given tag', async () => {
		await withWorkspace({}, async (workspace: Workspace) => {
			process.chdir(workspace.repoPath);
			assert.equal(await getPreviousReleaseTag('v4.9.0'), 'v4.8.0');
		});
	});

	it('ignores pre-release tags', async () => {
		await withWorkspace({}, async (workspace: Workspace) => {
			workspace.gitInWorkspace(['tag', 'v4.9.1-0']);
			process.chdir(workspace.repoPath);
			assert.equal(await getPreviousReleaseTag(), 'v4.9.0');
		});
	});

	it('ignores release tags on side branches that are not ancestors of HEAD', async () => {
		await withWorkspace({}, async (workspace: Workspace) => {
			workspace.gitInWorkspace(['checkout', '-b', 'side-branch']);
			workspace.gitInWorkspace(['commit', '--allow-empty', '-m', 'A side branch commit']);
			workspace.gitInWorkspace(['tag', 'v9.9.9']);
			workspace.gitInWorkspace(['checkout', 'master']);
			process.chdir(workspace.repoPath);
			assert.equal(await getPreviousReleaseTag(), 'v4.9.0');
		});
	});

	it('throws when no strict release tag is among the ancestors of HEAD', async () => {
		await withWorkspace({}, async (workspace: Workspace) => {
			workspace.gitInWorkspace(['tag', '-d', 'v4.8.0']);
			workspace.gitInWorkspace(['tag', '-d', 'v4.9.0']);
			process.chdir(workspace.repoPath);
			await assert.rejects(
				async () => getPreviousReleaseTag(),
				/Could not find any previous release tag/u
			);
		});
	});
});

describe('getIncludedPRs', () => {
	it('reads the commits of included pull requests one at a time', async () => {
		await withWorkspace(
			{
				commits: ['Fix a bug (#101)', 'Add a feature (#102)', 'Improve the docs (#103)']
			},
			async (workspace: Workspace) => {
				process.chdir(workspace.repoPath);
				let commitsReadsInProgress = 0;
				let maxCommitsReadsInProgress = 0;
				const readPrs: number[] = [];
				const repo = createRepoStub(async pr => {
					commitsReadsInProgress++;
					maxCommitsReadsInProgress = Math.max(maxCommitsReadsInProgress, commitsReadsInProgress);
					readPrs.push(pr);
					await delay(10);
					commitsReadsInProgress--;
					return {
						data: [{ author: null, commit: { author: { name: `commit-author-${pr}` } } }]
					};
				});
				const includedPRs = await getIncludedPRs('v4.9.0', 'HEAD', repo, null, false);
				assert.equal(maxCommitsReadsInProgress, 1);
				assert.deepEqual(readPrs, [101, 102, 103]);
				assert.deepEqual(
					includedPRs.map(({ authors, pr }) => ({ authors, pr })),
					[
						{ authors: ['author-101', 'commit-author-101'], pr: 101 },
						{ authors: ['author-102', 'commit-author-102'], pr: 102 },
						{ authors: ['author-103', 'commit-author-103'], pr: 103 }
					]
				);
			}
		);
	});

	it('retries reading pull request commits when GitHub reports too many reads in progress', async () => {
		await withWorkspace({ commits: ['Fix a bug (#101)'] }, async (workspace: Workspace) => {
			process.chdir(workspace.repoPath);
			let attempts = 0;
			const repo = createRepoStub(async pr => {
				attempts++;
				if (attempts === 1) {
					throw createGithubResponseError(
						403,
						'Forbidden',
						'Too many pull request commit reads are in progress for this repository'
					);
				}
				return {
					data: [{ author: null, commit: { author: { name: `commit-author-${pr}` } } }]
				};
			});
			const includedPRs = await getIncludedPRs('v4.9.0', 'HEAD', repo, null, false);
			assert.equal(attempts, 2);
			assert.deepEqual(includedPRs, [
				{
					authors: ['author-101', 'commit-author-101'],
					closed: [],
					pr: 101,
					text: 'Fix a bug'
				}
			]);
		});
	});

	it('does not retry when reading pull request commits fails for another reason', async () => {
		await withWorkspace({ commits: ['Fix a bug (#101)'] }, async (workspace: Workspace) => {
			process.chdir(workspace.repoPath);
			let attempts = 0;
			const repo = createRepoStub(async () => {
				attempts++;
				throw createGithubResponseError(401, 'Unauthorized', 'Bad credentials');
			});
			await assert.rejects(
				async () => getIncludedPRs('v4.9.0', 'HEAD', repo, null, false),
				/Unauthorized/u
			);
			assert.equal(attempts, 1);
		});
	});
});
