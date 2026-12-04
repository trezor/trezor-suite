import { assertErr, ok, typeErrorToIssues } from '@evolu/common';

import { asNetworkSymbol } from '@trezor/network-module-types';

import { StakingProviderId, StakingProvider } from './stakingProvider';
import { mockStakingProvider } from '../mocks';

describe('StakingProvider', () => {
    it('parses a provider unchanged', () => {
        const provider = mockStakingProvider();

        expect(StakingProvider.fromUnknown(provider)).toEqual(ok(provider));
    });

    it('allows identities for a subset of networks', () => {
        const provider = mockStakingProvider({
            identities: { [asNetworkSymbol('ada')]: ['pool1'] },
        });

        expect(StakingProvider.orThrow(provider).identities).toEqual({ ada: ['pool1'] });
    });

    it('accepts an external provider without links', () => {
        const provider = {
            id: StakingProviderId.orThrow('lido'),
            name: 'Lido',
            status: 'external',
            identities: {},
        };

        expect(StakingProvider.fromUnknown(provider)).toEqual(ok(provider));
    });

    it.each(['retired', 'curated'] as const)('accepts a %s provider without links', status => {
        const provider = {
            id: StakingProviderId.orThrow('fivebinaries'),
            name: 'FiveBinaries',
            status,
            identities: {},
        };

        expect(StakingProvider.fromUnknown(provider)).toEqual(ok(provider));
    });

    it('rejects an active provider without a website', () => {
        const result = StakingProvider.fromUnknown({ ...mockStakingProvider(), links: {} });

        assertErr(result);
        expect(typeErrorToIssues(StakingProvider, result.error)[0].path).toEqual(['links', 'website']);
    });

    it.each(['Everstake', 'ever:stake', '-everstake', ''])('rejects the provider id %j', id => {
        const result = StakingProvider.fromUnknown({ ...mockStakingProvider(), id });

        expect(result.ok).toBe(false);
    });

    it('rejects an unknown key', () => {
        const result = StakingProvider.fromUnknown({ ...mockStakingProvider(), logo: 'x' });

        assertErr(result);
        expect(typeErrorToIssues(StakingProvider, result.error)[0].message).toContain('is not allowed');
    });

    it('rejects an unknown status', () => {
        const result = StakingProvider.fromUnknown({
            ...mockStakingProvider(),
            status: 'paused',
        });

        expect(result.ok).toBe(false);
    });
});
