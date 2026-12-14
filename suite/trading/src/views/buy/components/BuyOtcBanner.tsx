import {
    cryptoIdToNetworkAndContractAddress,
    selectBuyFormCountry,
    selectBuyFormCryptoId,
    selectBuyFormOtcFiatAmount,
    selectBuyFormOtcFiatCurrency,
    useTradingBuyCatalogQuery,
} from '@suite-common/trading';

import { OtcBanner } from '../../../components/OtcBanner/OtcBanner';
import { useBuyFormSelector } from '../hooks/useBuyFormSelector';

export const BuyOtcBanner = () => {
    const fiatAmount = useBuyFormSelector(selectBuyFormOtcFiatAmount);
    const fiatCurrency = useBuyFormSelector(selectBuyFormOtcFiatCurrency);
    const { data: buyCatalog } = useTradingBuyCatalogQuery();
    const country = useBuyFormSelector(state => selectBuyFormCountry(state, buyCatalog?.buyInfo));
    const cryptoId = useBuyFormSelector(selectBuyFormCryptoId);

    const { network, contractAddress } = cryptoIdToNetworkAndContractAddress(cryptoId);

    return (
        <OtcBanner
            description="TR_TRADING_OTC_INFO_BUY"
            buttonLabel="TR_TRADING_OTC_LINK_BUY"
            fiatAmount={fiatAmount}
            fiatCurrency={fiatCurrency}
            country={country}
            networkSymbol={network?.symbol}
            contractAddress={contractAddress}
        />
    );
};
