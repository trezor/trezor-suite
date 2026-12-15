import { useSelector } from 'react-redux';

import {
    type BuyFormSelectorState,
    cryptoIdToNetworkAndContractAddress,
    selectBuyFormCountry,
    selectBuyFormCryptoId,
    selectBuyFormOtcFiatAmount,
    selectBuyFormOtcFiatCurrency,
    useTradingBuyCatalogQuery,
} from '@suite-common/trading';

import { OtcBanner } from '../../../components/OtcBanner/OtcBanner';

export const BuyOtcBanner = () => {
    const fiatAmount = useSelector(selectBuyFormOtcFiatAmount);
    const fiatCurrency = useSelector(selectBuyFormOtcFiatCurrency);
    const { data: buyCatalog } = useTradingBuyCatalogQuery();
    const country = useSelector((state: BuyFormSelectorState) =>
        selectBuyFormCountry(state, buyCatalog?.buyInfo),
    );
    const cryptoId = useSelector(selectBuyFormCryptoId);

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
