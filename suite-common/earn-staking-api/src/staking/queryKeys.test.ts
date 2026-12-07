import { asAccountDescriptor } from '@suite-common/wallet-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { earnStakingQueryKeys } from './queryKeys';

const sol = asNetworkSymbol('sol');
const descriptor = asAccountDescriptor('solana-address');

describe('earnStakingQueryKeys.solanaRewardsTotal', () => {
    it('keys the query by symbol and descriptor', () => {
        expect(earnStakingQueryKeys.solanaRewardsTotal(sol, descriptor).queryKey).toEqual([
            'earnStaking',
            'solanaRewardsTotal',
            'sol',
            'solana-address',
        ]);
    });

    it('rejects unbranded params', () => {
        // @ts-expect-error a plain string is not a NetworkSymbol
        earnStakingQueryKeys.solanaRewardsTotal('sol', descriptor);
        // @ts-expect-error a plain string is not an AccountDescriptor
        earnStakingQueryKeys.solanaRewardsTotal(sol, 'solana-address');
    });
});
