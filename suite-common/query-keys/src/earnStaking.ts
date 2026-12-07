import { createQueryKeys } from '@suite-common/react-query';
import type { Account, AccountDescriptor } from '@suite-common/wallet-types';

export const earnStakingQueryKeys = createQueryKeys('earnStaking', {
    solanaRewardsTotal: (symbol: Account['symbol'], descriptor: AccountDescriptor) => [
        symbol,
        descriptor,
    ],
});
