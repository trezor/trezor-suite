import { dashboardUrl } from '@trezor/perf-e2e/src/store';

import { readParams, toPullRequest } from './params';

describe('readParams', () => {
    it('opens develop on web when the address names nothing', () => {
        expect(readParams('')).toEqual({ platform: 'web', branch: 'develop', pr: '', metric: '' });
    });

    it('opens the pull request a published run links to', () => {
        const link = new URL(dashboardUrl({ platform: 'desktop', prNumber: '35380' }));

        expect(readParams(link.search)).toMatchObject({ platform: 'desktop', pr: '35380' });
    });

    it('opens the branch a published run links to', () => {
        const link = new URL(dashboardUrl({ platform: 'android', branch: 'feat/thing' }));

        expect(readParams(link.search)).toMatchObject({
            platform: 'android',
            branch: 'feat/thing',
        });
    });
});

describe('toPullRequest', () => {
    it('accepts a number and nothing else, so it can only pick an index under pr/', () => {
        expect(toPullRequest(' 36010 ')).toBe('36010');
        expect(toPullRequest('../develop')).toBe('');
        expect(toPullRequest(null)).toBe('');
    });

    it('rejects a leading zero, which the number the index is keyed by never has', () => {
        expect(toPullRequest('035380')).toBe('');
    });
});
