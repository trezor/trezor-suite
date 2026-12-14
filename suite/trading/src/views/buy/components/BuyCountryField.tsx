import { selectBuyFormCountry } from '@suite-common/trading';

import { CountrySelect } from '../../../components/CountrySelect/CountrySelect';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormCatalogSelector } from '../hooks/useBuyFormSelector';

export const BuyCountryField = () => {
    const country = useBuyFormCatalogSelector(selectBuyFormCountry);
    const { changeCountry } = useBuyFormActions();

    return <CountrySelect value={country} onChange={changeCountry} label="TR_TRADING_COUNTRY" />;
};
