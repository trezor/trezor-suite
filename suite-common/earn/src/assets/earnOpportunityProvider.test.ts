import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import { stakingProviderIdSchema } from '@suite-common/earn-staking-common';
import { mockStakingProductDescriptor } from '@suite-common/earn-staking-common/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type EarnOpportunity } from './earnAssets';
import { getEarnOpportunityProviderName } from './earnOpportunityProvider';

const eth = asNetworkSymbol('eth');

const createStakingOpportunity = (providerId: string): EarnOpportunity => {
    const descriptor = mockStakingProductDescriptor({
        providerId: stakingProviderIdSchema.parse(providerId),
    });

    return {
        kind: 'staking',
        id: descriptor.id,
        networkSymbol: eth,
        rate: null,
        rateKind: 'apy',
        descriptor,
    };
};

describe(getEarnOpportunityProviderName.name, () => {
    it('names the provider of a staking product', () => {
        expect(getEarnOpportunityProviderName(createStakingOpportunity('everstake'))).toBe(
            'Everstake',
        );
    });

    it('falls back to the id of a staking provider it has no name for', () => {
        expect(getEarnOpportunityProviderName(createStakingOpportunity('some-pool'))).toBe(
            'some-pool',
        );
    });

    it('names Morpho for a vault', () => {
        expect(
            getEarnOpportunityProviderName({
                kind: 'yield',
                id: 'usdc-eth',
                networkSymbol: eth,
                rate: 3.68,
                rateKind: 'apy',
                vault: { id: 'usdc-eth' } as unknown as YieldDtoV2,
            }),
        ).toBe('Morpho');
    });
});
