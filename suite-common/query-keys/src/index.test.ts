import { asNetworkSymbol } from '@suite-common/wallet-config';
import { asAccountDescriptor } from '@suite-common/wallet-types';

import { queryKeys } from './index';

const sol = asNetworkSymbol('sol');
const descriptor = asAccountDescriptor('solana-address');

describe('queryKeys.earnStaking.solanaRewardsTotal', () => {
    it('keys the query by symbol and descriptor', () => {
        expect(queryKeys.earnStaking.solanaRewardsTotal(sol, descriptor).queryKey).toEqual([
            'earnStaking',
            'solanaRewardsTotal',
            'sol',
            'solana-address',
        ]);
    });

    it('rejects unbranded params', () => {
        // @ts-expect-error a plain string is not a NetworkSymbol
        queryKeys.earnStaking.solanaRewardsTotal('sol', descriptor);
        // @ts-expect-error a plain string is not an AccountDescriptor
        queryKeys.earnStaking.solanaRewardsTotal(sol, 'solana-address');
    });
});
