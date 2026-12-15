import { useSelector } from 'react-redux';

import {
    type BuyFormSelectorState,
    isCountrySubdivisionRequired,
    selectBuyFormCountry,
    selectBuyFormCountrySubdivision,
    useTradingBuyCatalogQuery,
} from '@suite-common/trading';

import { CountrySubdivisionSelect } from '../../../components/CountrySubdivisionSelect/CountrySubdivisionSelect';
import { useBuyFormActions } from '../hooks/useBuyFormActions';

export const BuyCountrySubdivisionField = () => {
    const { data: buyCatalog } = useTradingBuyCatalogQuery();
    const country = useSelector((state: BuyFormSelectorState) =>
        selectBuyFormCountry(state, buyCatalog?.buyInfo),
    );
    const subdivision = useSelector((state: BuyFormSelectorState) =>
        selectBuyFormCountrySubdivision(state, buyCatalog?.buyInfo),
    );
    const { changeCountrySubdivision } = useBuyFormActions();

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
