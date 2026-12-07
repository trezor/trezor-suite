import { Octokit } from '@octokit/rest';

import { DEVELOP_BRANCH, GITHUB_REPOSITORY } from './config';

export type RootBranchResolver = (branch: string) => Promise<string>;

export const createRootBranchResolver = (): RootBranchResolver => {
    const token = process.env.GITHUB_TOKEN;
    if (!token) {
        throw new Error('GITHUB_TOKEN env var is not set');
    }

    const octokit = new Octokit({ auth: token });
    const baseByBranch = new Map<string, string | undefined>();

    const getPullRequestBase = async (branch: string) => {
        if (!baseByBranch.has(branch)) {
            const { data } = await octokit.rest.pulls.list({
                ...GITHUB_REPOSITORY,
                head: `${GITHUB_REPOSITORY.owner}:${branch}`,
                state: 'all',
                per_page: 1,
            });
            baseByBranch.set(branch, data[0]?.base.ref);
        }

        return baseByBranch.get(branch);
    };

    return async branch => {
        const visited = new Set([branch]);
        let rootBranch = branch;
        let base = await getPullRequestBase(rootBranch);

        while (base && base !== DEVELOP_BRANCH && !visited.has(base)) {
            visited.add(base);
            rootBranch = base;
            base = await getPullRequestBase(rootBranch);
        }

        return rootBranch;
    };
};
