import { useSelector } from 'react-redux';

import { type DeviceKey } from '@suite-common/suite-types';
import {
    selectBaseCurrency,
    useMissingRateTickersQuery,
    useYieldOpportunities,
} from '@suite-common/wallet-core';

import { type EarnRootState, selectEarnMissingTickerIds } from '../state/earnSelectors';

export const useEarnMissingRateTickersQuery = (deviceKey: DeviceKey | undefined) => {
    const baseCurrency = useSelector(selectBaseCurrency);

    const { yieldOpportunities } = useYieldOpportunities();

    const missingEarnRateTickers = useSelector((state: EarnRootState) =>
        selectEarnMissingTickerIds(state, yieldOpportunities, deviceKey),
    );

    const missingRateTickersQuery = useMissingRateTickersQuery({
        missingRateTickers: missingEarnRateTickers,
        baseCurrencyCode: baseCurrency,
    });

    const isFiatRatesLoading = missingRateTickersQuery.isFetching;

    const onRetry = missingRateTickersQuery.refetch;

    return { isFiatRatesLoading, onRetry };
};
