import { useSelector } from 'react-redux';

import {
    type SellFormSelectorState,
    selectSellFormCountry,
    useTradingSellCatalogQuery,
} from '@suite-common/trading';

import { CountrySelect } from '../../../components/CountrySelect/CountrySelect';
import { useSellFormActions } from '../hooks/useSellFormActions';

export const SellCountryField = () => {
    const { data: sellCatalog } = useTradingSellCatalogQuery();
    const country = useSelector((state: SellFormSelectorState) =>
        selectSellFormCountry(state, sellCatalog),
    );
    const { changeCountry } = useSellFormActions();

    return <CountrySelect value={country} onChange={changeCountry} label="TR_TRADING_COUNTRY" />;
};
