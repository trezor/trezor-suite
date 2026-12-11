import {
    SILENT_QUERY_META,
    commonQueryKeys,
    keepPreviousData,
    skipToken,
    useQuery,
} from '@suite-common/react-query';
import { getNetwork } from '@suite-common/wallet-config';
import {
    LIDO_WITHDRAWAL_REFRESH_INTERVAL_MS,
    fetchLidoWithdrawalDays,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { BigNumber } from '@trezor/utils';

import { useLidoStaking } from './useLidoStaking';

type UseLidoWithdrawalDaysParams = {
    account: Account;
    // In whole wstETH, as it is typed in.
    wstETHAmount: string;
};

/**
 * The estimated wait of a withdrawal, in days: of the amount once one is entered, as a larger
 * withdrawal waits longer, and of the queue in general until then. Lido is asked with what the
 * amount is worth rounded up to whole stETH, so the exact amount stays on the device.
 */
export const useLidoWithdrawalDays = ({
    account,
    wstETHAmount,
}: UseLidoWithdrawalDaysParams): number | null => {
    const { wstETHValue, withdrawalDays } = useLidoStaking(account);

    const amount = new BigNumber(wstETHAmount || 0);
    const stETHAmount =
        wstETHValue === null || !amount.gt(0)
            ? 0
            : amount
                  .times(wstETHValue)
                  .shiftedBy(-getNetwork(account.symbol).decimals)
                  .integerValue(BigNumber.ROUND_UP)
                  .toNumber();

    const { data } = useQuery({
        queryKey: commonQueryKeys.lidoWithdrawalDays(stETHAmount),
        queryFn:
            stETHAmount > 0
                ? ({ signal }) => fetchLidoWithdrawalDays({ stETHAmount, signal })
                : skipToken,
        staleTime: LIDO_WITHDRAWAL_REFRESH_INTERVAL_MS,
        placeholderData: keepPreviousData,
        retry: false,
        meta: SILENT_QUERY_META,
    });

    // The estimate of the amount entered before stays as a placeholder while the next one loads,
    // which an emptied field does not ask for.
    return (stETHAmount > 0 ? data : undefined) ?? withdrawalDays;
};
