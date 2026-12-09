import { useQuery } from '@suite-common/react-query';
import { returnStableArrayIfEmpty } from '@trezor/redux-utils';

import { tradingQueryKeys } from '../queryKeys';
import { type TradingCountryCode, type TradingOTC } from '../types';

export const getOtcProvidersByCountry = (
    data: TradingOTC | null | undefined,
    country: TradingCountryCode,
) =>
    returnStableArrayIfEmpty(data?.links?.filter(link => link.allowedCountries?.includes(country)));

export const useFetchOtc = () => useQuery(tradingQueryKeys.otcData);
