import type { StakingProductId, StakingProductInfo } from '@suite-common/earn-staking-common';
import { SILENT_QUERY_META, createQueryKeys, skipToken } from '@suite-common/react-query';
import {
    WALLET_SDK_SOURCE,
    isSupportedEthStakingNetworkSymbol,
    simulateUnstake,
} from '@suite-common/wallet-core';
import type { AccountDescriptor } from '@suite-common/wallet-types';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import type { NetworkSymbol } from '@trezor/network-module-types';
import { resolveAfter } from '@trezor/utils';

import type { StakingProductRepositoryDep } from './repository/createStakingProductRepository';

const UNSTAKE_SIMULATION_DEBOUNCE_MS = 300;

export const earnStakingQueryKeys = createQueryKeys('earnStaking', {
    // Only refreshStakingProductInfoThunk fetches; everything else reads the cache.
    stakingProductInfo: (productId: StakingProductId, deps?: StakingProductRepositoryDep) => ({
        queryKey: [productId],
        queryFn: deps
            ? ({ signal }): Promise<StakingProductInfo> =>
                  deps.stakingProductRepository
                      .get(productId)
                      .fetchProductInfo({ abortSignal: signal })
            : skipToken,
        gcTime: Infinity,
        networkMode: 'always' as const,
        meta: SILENT_QUERY_META,
    }),
    approximateInstantUnstakeAmount: (
        descriptor: AccountDescriptor | undefined,
        symbol: NetworkSymbol | undefined,
        amount: string | undefined,
        source: string = WALLET_SDK_SOURCE,
    ) => ({
        queryKey: [descriptor, symbol, amount, source],
        queryFn:
            descriptor &&
            symbol &&
            isSupportedEthStakingNetworkSymbol(symbol) &&
            amount &&
            isPositiveBalance(amount)
                ? async ({ signal }) => {
                      await resolveAfter(UNSTAKE_SIMULATION_DEBOUNCE_MS, signal);

                      return simulateUnstake({ amount, from: descriptor, symbol, source });
                  }
                : skipToken,
        retry: false,
        meta: SILENT_QUERY_META,
        refetchOnMount: 'always' as const,
    }),
});
