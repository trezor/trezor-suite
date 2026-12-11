import { SILENT_QUERY_META, skipToken, useQuery } from '@suite-common/react-query';
import { WALLET_SDK_SOURCE } from '@suite-common/wallet-core';
import type { Account } from '@suite-common/wallet-types';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import {
    isSupportedEthStakingNetworkSymbol,
    simulateUnstake,
} from '@trezor/network-ethereum-suite-common';
import { resolveAfter } from '@trezor/utils';

const DEBOUNCE_MS = 300;

type UseApproximateInstantUnstakeAmountParams = {
    account: Account | null;
    amount: string | undefined;
    source?: string;
};

export const useApproximateInstantUnstakeAmount = ({
    account,
    amount,
    source = WALLET_SDK_SOURCE,
}: UseApproximateInstantUnstakeAmountParams) => {
    const descriptor = account?.descriptor;
    const symbol = account?.symbol;

    const canSimulate =
        !!descriptor &&
        !!symbol &&
        isSupportedEthStakingNetworkSymbol(symbol) &&
        !!amount &&
        isPositiveBalance(amount);

    const { data, isSuccess, fetchStatus } = useQuery({
        queryKey: ['approximate-instant-unstake-amount', descriptor, symbol, amount, source],
        queryFn: canSimulate
            ? async ({ signal }) => {
                  await resolveAfter(DEBOUNCE_MS, signal);

                  return simulateUnstake({ amount, from: descriptor, symbol, source });
              }
            : skipToken,
        retry: false,
        meta: SILENT_QUERY_META,
        refetchOnMount: 'always',
    });

    return isSuccess && fetchStatus === 'idle' && data && isPositiveBalance(data) ? data : null;
};
