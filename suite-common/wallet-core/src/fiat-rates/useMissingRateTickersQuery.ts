import { useQuery } from '@suite-common/react-query';
import { type TickerId } from '@suite-common/wallet-types';
import { type BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { walletCoreQueryKeys } from '../queryKeys';

type UseMissingRateTickersQueryProps = {
    missingRateTickers: TickerId[];
    baseCurrencyCode: BaseCurrencyCode;
};

export const useMissingRateTickersQuery = ({
    missingRateTickers,
    baseCurrencyCode,
}: UseMissingRateTickersQueryProps) => {
    const deps = useServices(injectDispatch);

    return useQuery({
        ...walletCoreQueryKeys.missingRateTickers(missingRateTickers, baseCurrencyCode, deps),
        enabled: missingRateTickers.length > 0,
    });
};
