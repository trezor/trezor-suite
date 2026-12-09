import { useQuery } from '@suite-common/react-query';
import { type TickerId, type Timestamp } from '@suite-common/wallet-types';
import { type BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { walletCoreQueryKeys } from '../queryKeys';
import { updateFiatRatesThunk } from './fiatRatesThunks';

type UseMissingRateTickersQueryProps = {
    missingRateTickers: TickerId[];
    baseCurrencyCode: BaseCurrencyCode;
};

export const useMissingRateTickersQuery = ({
    missingRateTickers,
    baseCurrencyCode,
}: UseMissingRateTickersQueryProps) => {
    const { dispatch } = useServices(injectDispatch);

    return useQuery({
        queryKey: walletCoreQueryKeys.missingRateTickers(missingRateTickers, baseCurrencyCode)
            .queryKey,
        queryFn: () =>
            dispatch(
                updateFiatRatesThunk({
                    tickers: missingRateTickers,
                    baseCurrencyCode,
                    rateType: 'current',
                    fetchAttemptTimestamp: Date.now() as Timestamp,
                    forceFetchToken: true,
                }),
            ).unwrap(),
        enabled: missingRateTickers.length > 0,
    });
};
