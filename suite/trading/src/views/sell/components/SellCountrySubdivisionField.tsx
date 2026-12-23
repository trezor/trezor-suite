import { useSelector } from 'react-redux';

import {
    type SellFormSelectorState,
    isCountrySubdivisionRequired,
    selectSellFormCountry,
    selectSellFormCountrySubdivision,
    useTradingSellCatalogQuery,
} from '@suite-common/trading';

import { CountrySubdivisionSelect } from '../../../components/CountrySubdivisionSelect/CountrySubdivisionSelect';
import { useSellFormActions } from '../hooks/useSellFormActions';

export const SellCountrySubdivisionField = () => {
    const { data: sellCatalog } = useTradingSellCatalogQuery();
    const country = useSelector((state: SellFormSelectorState) =>
        selectSellFormCountry(state, sellCatalog),
    );
    const subdivision = useSelector((state: SellFormSelectorState) =>
        selectSellFormCountrySubdivision(state, sellCatalog),
    );
    const { changeCountrySubdivision } = useSellFormActions();

    if (!isCountrySubdivisionRequired(country)) {
        return null;
    }

    return (
        <CountrySubdivisionSelect
            country={country}
            value={subdivision}
            onChange={countrySubdivision =>
                changeCountrySubdivision({ country, countrySubdivision })
            }
            label="TR_TRADING_COUNTRY_SUBDIVISION"
        />
    );
};
