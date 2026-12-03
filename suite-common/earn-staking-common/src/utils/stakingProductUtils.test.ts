import { asNetworkSymbol } from '@trezor/network-module-types';

import { mockStakingProductDescriptor } from '../../mocks';
import { stakingProviderIdSchema } from '../stakingProvider';
import { isStakingProductOf } from './stakingProductUtils';

const ethereumPooled = mockStakingProductDescriptor();
const solanaExternal = mockStakingProductDescriptor({
    networkSymbol: asNetworkSymbol('sol'),
    providerId: stakingProviderIdSchema.parse('external'),
    type: 'native',
});

describe('isStakingProductOf', () => {
    it('matches on the network type alone', () => {
        expect(isStakingProductOf(ethereumPooled, { networkType: 'ethereum' })).toBe(true);
        expect(isStakingProductOf(solanaExternal, { networkType: 'ethereum' })).toBe(false);
    });

    it('matches on every given field', () => {
        expect(
            isStakingProductOf(solanaExternal, {
                networkType: 'solana',
                providerId: stakingProviderIdSchema.parse('external'),
                type: 'native',
            }),
        ).toBe(true);
        expect(
            isStakingProductOf(solanaExternal, {
                networkType: 'solana',
                providerId: stakingProviderIdSchema.parse('everstake'),
            }),
        ).toBe(false);
        expect(
            isStakingProductOf(ethereumPooled, { networkType: 'ethereum', type: 'liquid' }),
        ).toBe(false);
    });

    it('tells a testnet product from its mainnet by the symbol only', () => {
        const hoodiPooled = mockStakingProductDescriptor({
            networkSymbol: asNetworkSymbol('thod'),
        });

        expect(isStakingProductOf(hoodiPooled, { networkType: 'ethereum', type: 'pooled' })).toBe(
            true,
        );
        expect(isStakingProductOf(hoodiPooled, { networkSymbol: asNetworkSymbol('eth') })).toBe(
            false,
        );
    });

    it('matches every product without criteria', () => {
        expect(isStakingProductOf(ethereumPooled, {})).toBe(true);
    });
});
