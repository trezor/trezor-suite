import { useSelector } from 'react-redux';

import {
    type BuyFormSelectorState,
    selectBuyFormCountry,
    useTradingBuyCatalogQuery,
} from '@suite-common/trading';

import { CountrySelect } from '../../../components/CountrySelect/CountrySelect';
import { useBuyFormActions } from '../hooks/useBuyFormActions';

export const BuyCountryField = () => {
    const { data: buyCatalog } = useTradingBuyCatalogQuery();
    const country = useSelector((state: BuyFormSelectorState) =>
        selectBuyFormCountry(state, buyCatalog?.buyInfo),
    );
    const { changeCountry } = useBuyFormActions();

    return <CountrySelect value={country} onChange={changeCountry} label="TR_TRADING_COUNTRY" />;
};
