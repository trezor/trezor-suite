export type DashboardParams = {
    platform: string;
    branch: string;
    pr: string;
    metric: string;
};

// GitHub's number, which the store keys a pull request's index by: no leading zero.
const PULL_REQUEST = /^[1-9]\d*$/;

/** A pull request is a number or nothing, so it can only ever pick an index under `pr/`. */
export const toPullRequest = (value: string | null): string => {
    const trimmed = (value ?? '').trim();

    return PULL_REQUEST.test(trimmed) ? trimmed : '';
};

export const readParams = (search: string): DashboardParams => {
    const params = new URLSearchParams(search);

    return {
        platform: params.get('platform') || 'web',
        branch: params.get('branch') || 'develop',
        pr: toPullRequest(params.get('pr')),
        metric: params.get('metric') || '',
    };
};
