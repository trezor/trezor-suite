import { getOtcProvidersByCountry } from '../queries/useFetchOtc';
import { type TradingCountryCode, type TradingOTC } from '../types';

type IsOtcAvailableParams = {
    otcData: TradingOTC | null | undefined;
    country: TradingCountryCode;
    fiatAmount: string;
    fiatCurrency: string;
};

export const isOtcAvailable = ({
    otcData,
    country,
    fiatAmount,
    fiatCurrency,
}: IsOtcAvailableParams) => {
    const minFiatLimits: Partial<Record<string, number>> | undefined = otcData?.minFiatLimits;
    const minFiatLimit = minFiatLimits?.[fiatCurrency.toLowerCase()];

    if (!fiatAmount || !minFiatLimit) {
        return false;
    }

    return (
        Number(fiatAmount) >= minFiatLimit && getOtcProvidersByCountry(otcData, country).length > 0
    );
};
