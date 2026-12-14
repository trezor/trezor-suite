import {
    isCountrySubdivisionRequired,
    selectBuyFormCountry,
    selectBuyFormCountrySubdivision,
    useTradingBuyCatalogQuery,
} from '@suite-common/trading';

import { CountrySubdivisionSelect } from '../../../components/CountrySubdivisionSelect/CountrySubdivisionSelect';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormSelector } from '../hooks/useBuyFormSelector';

export const BuyCountrySubdivisionField = () => {
    const { data: buyCatalog } = useTradingBuyCatalogQuery();
    const country = useBuyFormSelector(state => selectBuyFormCountry(state, buyCatalog?.buyInfo));
    const subdivision = useBuyFormSelector(state =>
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
