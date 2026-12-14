import {
    isCountrySubdivisionRequired,
    selectBuyFormCountry,
    selectBuyFormCountrySubdivision,
} from '@suite-common/trading';

import { CountrySubdivisionSelect } from '../../../components/CountrySubdivisionSelect/CountrySubdivisionSelect';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormCatalogSelector } from '../hooks/useBuyFormSelector';

export const BuyCountrySubdivisionField = () => {
    const country = useBuyFormCatalogSelector(selectBuyFormCountry);
    const subdivision = useBuyFormCatalogSelector(selectBuyFormCountrySubdivision);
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
