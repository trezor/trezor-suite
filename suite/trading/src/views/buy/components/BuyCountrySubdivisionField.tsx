import { isCountrySubdivisionRequired } from '@suite-common/trading';

import { CountrySubdivisionSelect } from '../../../components/CountrySubdivisionSelect/CountrySubdivisionSelect';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormSelector } from '../hooks/useBuyFormSelector';
import { selectBuyFormCountry, selectBuyFormCountrySubdivision } from '../state/buyFormSelectors';

export const BuyCountrySubdivisionField = () => {
    const country = useBuyFormSelector(selectBuyFormCountry);
    const subdivision = useBuyFormSelector(selectBuyFormCountrySubdivision);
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
