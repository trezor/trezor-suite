import { useSelector } from 'react-redux';

import { useDateFnsLocale } from '@suite/intl';
import { selectLanguage } from '@suite/settings';
import { formatDurationStrict } from '@suite-common/suite-utils';
import { selectTradingComposedTransactionInfo } from '@suite-common/trading';
import { getNetworkType } from '@suite-common/wallet-config';
import { type FeesRootState, selectRawNetworkFeeInfo } from '@suite-common/wallet-core';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { getTxEstimatedTimeSeconds } from '../utils/detailProgress';

export const useDetailTxEstimatedTime = (networkSymbol: NetworkSymbol | undefined) => {
    const locale = useDateFnsLocale(useSelector(selectLanguage));
    const composedTransaction = useSelector(selectTradingComposedTransactionInfo);
    const feeInfo = useSelector((state: FeesRootState) =>
        selectRawNetworkFeeInfo(state, networkSymbol),
    );
    const networkType = networkSymbol ? getNetworkType(networkSymbol) : undefined;
    const estimatedTimeSeconds = getTxEstimatedTimeSeconds(
        networkType,
        feeInfo,
        composedTransaction,
    );

    return estimatedTimeSeconds
        ? `~${formatDurationStrict(estimatedTimeSeconds, locale)}`
        : undefined;
};
