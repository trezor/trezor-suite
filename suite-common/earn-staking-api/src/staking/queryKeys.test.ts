import { asAccountDescriptor } from '@suite-common/wallet-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { earnStakingApiQueryKeys } from './queryKeys';

const sol = asNetworkSymbol('sol');
const descriptor = asAccountDescriptor('solana-address');

describe('earnStakingApiQueryKeys.solanaRewardsTotal', () => {
    it('keys the query by symbol and descriptor', () => {
        expect(earnStakingApiQueryKeys.solanaRewardsTotal(sol, descriptor).queryKey).toEqual([
            'earnStakingApi',
            'solanaRewardsTotal',
            'sol',
            'solana-address',
        ]);
    });

    it('rejects unbranded params', () => {
        // @ts-expect-error a plain string is not a NetworkSymbol
        earnStakingApiQueryKeys.solanaRewardsTotal('sol', descriptor);
        // @ts-expect-error a plain string is not an AccountDescriptor
        earnStakingApiQueryKeys.solanaRewardsTotal(sol, 'solana-address');
    });
});
