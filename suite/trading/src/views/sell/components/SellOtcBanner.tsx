import { useSelector } from 'react-redux';

import {
    type SellFormSelectorState,
    cryptoIdToNetworkAndContractAddress,
    selectSellFormCountry,
    selectSellFormCryptoId,
    selectSellFormOtcFiatAmount,
    selectSellFormOtcFiatCurrency,
    useTradingSellCatalogQuery,
} from '@suite-common/trading';

import { OtcBanner } from '../../../components/OtcBanner/OtcBanner';

export const SellOtcBanner = () => {
    const fiatAmount = useSelector(selectSellFormOtcFiatAmount);
    const fiatCurrency = useSelector(selectSellFormOtcFiatCurrency);
    const { data: sellCatalog } = useTradingSellCatalogQuery();
    const country = useSelector((state: SellFormSelectorState) =>
        selectSellFormCountry(state, sellCatalog),
    );
    const cryptoId = useSelector(selectSellFormCryptoId);

    const { network, contractAddress } = cryptoIdToNetworkAndContractAddress(cryptoId);

    return (
        <OtcBanner
            description="TR_TRADING_OTC_INFO_SELL"
            buttonLabel="TR_TRADING_OTC_LINK_SELL"
            fiatAmount={fiatAmount}
            fiatCurrency={fiatCurrency}
            country={country}
            networkSymbol={network?.symbol}
            contractAddress={contractAddress}
        />
    );
};
