import { selectBuyFormCountry, useTradingBuyCatalogQuery } from '@suite-common/trading';

import { CountrySelect } from '../../../components/CountrySelect/CountrySelect';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormSelector } from '../hooks/useBuyFormSelector';

export const BuyCountryField = () => {
    const { data: buyCatalog } = useTradingBuyCatalogQuery();
    const country = useBuyFormSelector(state => selectBuyFormCountry(state, buyCatalog?.buyInfo));
    const { changeCountry } = useBuyFormActions();

    return <CountrySelect value={country} onChange={changeCountry} label="TR_TRADING_COUNTRY" />;
};
