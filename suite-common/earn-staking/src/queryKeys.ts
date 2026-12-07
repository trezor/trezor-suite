import type { StakingProductId } from '@suite-common/earn-staking-common';
import { createQueryKeys } from '@suite-common/react-query';
import type { AccountDescriptor } from '@suite-common/wallet-types';
import type { NetworkSymbol } from '@trezor/network-module-types';

export const earnStakingQueryKeys = createQueryKeys('earnStaking', {
    stakingProductInfo: (productId: StakingProductId) => [productId],
    approximateInstantUnstakeAmount: (
        descriptor: AccountDescriptor | undefined,
        symbol: NetworkSymbol | undefined,
        amount: string | undefined,
        source: string,
    ) => [descriptor, symbol, amount, source],
});
